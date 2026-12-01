import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@/features/chat/signed-urls", () => ({
  downloadUrl: vi.fn(async (path: string) => `https://storage.test/${path}`),
}));

import { toast } from "sonner";
import { prefetchPhoto, savePhotoFile, saveWithToast } from "@/features/chat/save-photo";

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1";
const MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Safari/605.1.15";

const photo = () => new File([new Uint8Array([0xff, 0xd8, 0xff, 1, 2, 3])], "booth.jpg", { type: "image/jpeg" });
let clicked: { href: string; download: string }[];

function setUp(opts: { ua: string; touch?: number; bridge?: (b: unknown) => Promise<unknown>; share?: () => Promise<void> }) {
  clicked = [];
  vi.stubGlobal("window", {
    webkit: opts.bridge ? { messageHandlers: { duoSavePhoto: { postMessage: opts.bridge } } } : undefined,
  });
  vi.stubGlobal("navigator", {
    userAgent: opts.ua,
    maxTouchPoints: opts.touch ?? 0,
    canShare: opts.share ? () => true : undefined,
    share: opts.share,
  });
  vi.stubGlobal("document", {
    body: { appendChild: () => {} },
    createElement: () => {
      const a = { href: "", download: "", click: () => clicked.push({ href: a.href, download: a.download }), remove: () => {} };
      return a;
    },
  });
  vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:photo");
  vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.mocked(toast.success).mockClear();
  vi.mocked(toast.error).mockClear();
});

describe("savePhotoFile", () => {
  it("in the iOS app, hands the exact bytes to the native bridge", async () => {
    const bridge = vi.fn(async () => "saved");
    setUp({ ua: IPHONE, bridge, share: vi.fn() });
    await expect(savePhotoFile(photo())).resolves.toBe("photos");
    expect(bridge).toHaveBeenCalledWith({ name: "booth.jpg", type: "image/jpeg", data: btoa("\xff\xd8\xff\x01\x02\x03") });
    expect(clicked).toEqual([]);
  });

  it("in the iOS app, explains a Photos permission refusal", async () => {
    setUp({ ua: IPHONE, bridge: async () => "denied" });
    await expect(savePhotoFile(photo())).rejects.toThrow(/Settings/);
  });

  it("on iPhone Safari, opens the share sheet with the file", async () => {
    const share = vi.fn(async () => {});
    setUp({ ua: IPHONE, share });
    await expect(savePhotoFile(photo())).resolves.toBe("shared");
    expect(share).toHaveBeenCalledWith({ files: [expect.objectContaining({ name: "booth.jpg" })] });
  });

  it("on iPadOS (reports as a Mac with touch), also shares", async () => {
    setUp({ ua: MAC, touch: 5, share: async () => {} });
    await expect(savePhotoFile(photo())).resolves.toBe("shared");
  });

  it("treats closing the share sheet as a cancel, not a failure", async () => {
    setUp({ ua: IPHONE, share: async () => Promise.reject(new DOMException("closed", "AbortError")) });
    await expect(savePhotoFile(photo())).resolves.toBe("cancelled");
    expect(clicked).toEqual([]);
  });

  it("falls back to a download if sharing fails for another reason", async () => {
    setUp({ ua: IPHONE, share: async () => Promise.reject(new DOMException("no gesture", "NotAllowedError")) });
    await expect(savePhotoFile(photo())).resolves.toBe("downloaded");
    expect(clicked).toEqual([{ href: "blob:photo", download: "booth.jpg" }]);
  });

  it("on desktop, downloads under the original name even if sharing exists", async () => {
    const share = vi.fn();
    setUp({ ua: MAC, share });
    await expect(savePhotoFile(photo())).resolves.toBe("downloaded");
    expect(share).not.toHaveBeenCalled();
    expect(clicked).toEqual([{ href: "blob:photo", download: "booth.jpg" }]);
  });
});

describe("saveWithToast", () => {
  it("says where the photo went, and stays quiet for the share sheet", async () => {
    await saveWithToast(async () => "photos");
    await saveWithToast(async () => "downloaded");
    await saveWithToast(async () => "shared");
    await saveWithToast(async () => "cancelled");
    expect(vi.mocked(toast.success).mock.calls.map((c) => c[0])).toEqual(["Saved to Photos", "Downloaded"]);
  });

  it("shows the error's message", async () => {
    await saveWithToast(async () => Promise.reject(new Error("Couldn't get the photo.")));
    expect(toast.error).toHaveBeenCalledWith("Couldn't get the photo.");
  });
});

describe("prefetchPhoto", () => {
  it("fetches each photo once and keeps the original name and type", async () => {
    const fetchMock = vi.fn(async () => new Response(new Blob([new Uint8Array([1, 2])], { type: "image/png" })));
    vi.stubGlobal("fetch", fetchMock);
    const a = prefetchPhoto("room/1.png", "sunset.png", "image/png");
    const b = prefetchPhoto("room/1.png", "sunset.png", "image/png");
    expect(a).toBe(b);
    const f = await a;
    expect([f.name, f.type, f.size]).toEqual(["sunset.png", "image/png", 2]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("forgets a failed fetch so the next tap tries again", async () => {
    const fetchMock = vi.fn(async () => new Response("nope", { status: 500 }));
    vi.stubGlobal("fetch", fetchMock);
    await expect(prefetchPhoto("room/2.png", "x.png", "image/png")).rejects.toThrow("Couldn't get the photo.");
    await expect(prefetchPhoto("room/2.png", "x.png", "image/png")).rejects.toThrow();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});

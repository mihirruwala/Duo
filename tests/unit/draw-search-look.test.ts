import { describe, expect, it } from "vitest";
import { applyDraw, chunkPoints, encodeDraw, parseDraw, type DrawMessage, type Stroke } from "@/shared/draw";
import { likePattern } from "@/features/chat/chat-provider";
import { accentFor, lookStyle, wallpaperFor } from "@/shared/room-look";

describe("draw together messages", () => {
  it("round-trips a valid segment and rejects anything malformed or oversized", () => {
    const m: DrawMessage = { v: 1, t: "seg", id: "abc-1", c: 2, s: 1, p: [0, 0, 5000, 10000] };
    expect(parseDraw(encodeDraw(m))).toEqual(m);
    const bad = (x: unknown) => parseDraw(new TextEncoder().encode(JSON.stringify(x)));
    expect(bad({ ...m, p: [1, 2, 3] })).toBeNull(); // odd number of values
    expect(bad({ ...m, p: [0, 10001] })).toBeNull(); // off the board
    expect(bad({ ...m, c: 99 })).toBeNull();
    expect(bad({ ...m, id: "<img>" })).toBeNull();
    expect(bad({ v: 1, t: "erase-everything" })).toBeNull();
    expect(parseDraw(new Uint8Array(5000))).toBeNull();
  });

  it("appends segments to the same stroke, undoes one stroke, clears all", () => {
    let s: Stroke[] = [];
    s = applyDraw(s, { v: 1, t: "seg", id: "a-1", c: 0, s: 0, p: [1, 1, 2, 2] }, true);
    s = applyDraw(s, { v: 1, t: "seg", id: "a-1", c: 0, s: 0, p: [3, 3] }, true);
    s = applyDraw(s, { v: 1, t: "seg", id: "b-1", c: 1, s: 2, p: [9, 9] }, false);
    expect(s.map((x) => [x.id, x.p.length, x.mine])).toEqual([
      ["a-1", 6, true],
      ["b-1", 2, false],
    ]);
    s = applyDraw(s, { v: 1, t: "undo", id: "a-1" }, false);
    expect(s.map((x) => x.id)).toEqual(["b-1"]);
    expect(applyDraw(s, { v: 1, t: "clear" }, true)).toEqual([]);
  });

  it("erases as a stroke of its own, so undo brings the drawing back", () => {
    const m: DrawMessage = { v: 1, t: "erase", id: "e-01", s: 1, w: 300, h: 450, p: [5, 5] };
    expect(parseDraw(encodeDraw(m))).toEqual(m);
    const bad = (x: unknown) => parseDraw(new TextEncoder().encode(JSON.stringify(x)));
    expect(bad({ ...m, w: 0 })).toBeNull();
    expect(bad({ ...m, h: 10_001 })).toBeNull();
    let s = applyDraw([], { v: 1, t: "seg", id: "a-01", c: 3, s: 0, p: [1, 1] }, false);
    s = applyDraw(s, m, true);
    s = applyDraw(s, { ...m, p: [6, 6] }, true);
    expect(s[1]).toMatchObject({ erase: { w: 300, h: 450 }, p: [5, 5, 6, 6], mine: true });
    expect(applyDraw(s, { v: 1, t: "undo", id: "e-01" }, true).map((x) => x.id)).toEqual(["a-01"]);
  });

  it("splits long strokes into messages that fit, keeping x,y pairs together", () => {
    const p = Array.from({ length: 1000 }, (_, i) => i);
    const chunks = chunkPoints(p);
    expect(chunks.flat()).toEqual(p);
    expect(chunks.every((c) => c.length <= 240 && c.length % 2 === 0)).toBe(true);
  });
});

describe("chat search", () => {
  it("treats % and _ as plain text", () => {
    expect(likePattern("  100% sure_  ")).toBe("%100\\% sure\\_%");
    expect(likePattern("a\\b")).toBe("%a\\\\b%");
  });
});

describe("room looks", () => {
  it("falls back to the defaults for unknown ids and recolours the coral tokens", () => {
    expect(wallpaperFor("does-not-exist").id).toBe("none");
    expect(accentFor(undefined).id).toBe("coral");
    const style = lookStyle({ wallpaper: "stars", accent: "sky" });
    expect(style["--duo-coral"]).toBe(accentFor("sky").main);
    expect(style["--room-wallpaper"]).toContain("radial-gradient");
  });
});

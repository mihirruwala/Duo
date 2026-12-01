"use client";

import { toast } from "sonner";
import { downloadUrl } from "./signed-urls";

type ReplyBridge = { postMessage: (body: unknown) => Promise<unknown> };

function nativeBridge(): ReplyBridge | undefined {
  return (window as unknown as { webkit?: { messageHandlers?: { duoSavePhoto?: ReplyBridge } } }).webkit?.messageHandlers
    ?.duoSavePhoto;
}

/** iPhone / iPad (iPadOS reports itself as a Mac with touch). */
function isAppleTouch(): boolean {
  const ua = navigator.userAgent;
  return /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
}

function toBase64(bytes: Uint8Array): string {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

function triggerDownload(href: string, name: string) {
  const a = document.createElement("a");
  a.href = href;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

export type SaveResult = "photos" | "shared" | "downloaded" | "cancelled";

/**
 * Saves a photo to this device.
 * - DUO iOS app: straight into Photos through the native bridge.
 * - iPhone/iPad browsers: the share sheet, which has "Save Image".
 * - Everywhere else: a normal download.
 * Throws an Error with a user-facing message when it can't.
 */
export async function savePhotoFile(file: File): Promise<SaveResult> {
  const bridge = nativeBridge();
  if (bridge) {
    const reply = await bridge.postMessage({
      name: file.name,
      type: file.type,
      data: toBase64(new Uint8Array(await file.arrayBuffer())),
    });
    if (reply === "saved") return "photos";
    if (reply === "denied") throw new Error("DUO isn't allowed to add to Photos. You can turn it on in Settings › DUO.");
    throw new Error("Couldn't save the photo.");
  }
  if (isAppleTouch() && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return "shared";
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return "cancelled";
      // Fall through to a download.
    }
  }
  const href = URL.createObjectURL(file);
  triggerDownload(href, file.name);
  setTimeout(() => URL.revokeObjectURL(href), 30_000);
  return "downloaded";
}

// Recently fetched photos, so a tap can open the share sheet straight away
// (iOS only allows it right after a tap, and a slow fetch in between uses that up).
const files = new Map<string, Promise<File>>();
const MAX_CACHED = 8;

/** Starts fetching a private chat photo so a later save is instant. Safe to call often. */
export function prefetchPhoto(storagePath: string, fileName: string, mimeType: string): Promise<File> {
  const hit = files.get(storagePath);
  if (hit) return hit;
  const p = (async () => {
    const url = await downloadUrl(storagePath, fileName);
    if (!url) throw new Error("Couldn't get the photo.");
    const res = await fetch(url);
    if (!res.ok) throw new Error("Couldn't get the photo.");
    const blob = await res.blob();
    return new File([blob], fileName, { type: blob.type || mimeType });
  })();
  p.catch(() => files.delete(storagePath));
  files.set(storagePath, p);
  if (files.size > MAX_CACHED) files.delete(files.keys().next().value!);
  return p;
}

/** Fetches (or reuses) a private chat photo and saves it. */
export async function saveAttachmentPhoto(storagePath: string, fileName: string, mimeType: string): Promise<SaveResult> {
  return savePhotoFile(await prefetchPhoto(storagePath, fileName, mimeType));
}

/** Runs a save and reports how it went. */
export async function saveWithToast(save: () => Promise<SaveResult>): Promise<void> {
  try {
    const r = await save();
    if (r === "photos") toast.success("Saved to Photos");
    else if (r === "downloaded") toast.success("Downloaded");
    // "shared": the share sheet speaks for itself. "cancelled": nothing to say.
  } catch (e) {
    toast.error(e instanceof Error ? e.message : "Couldn't save the photo.");
  }
}

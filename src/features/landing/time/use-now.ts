"use client";

import { useSyncExternalStore } from "react";

/**
 * One shared clock for the whole page, ticking on the minute boundary, so every clock changes at the same
 * instant and there's one timer no matter how many clocks render. `null` on the server and during hydration,
 * so no server time ever reaches the HTML.
 */
let now = 0;
let timer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

function schedule() {
  now = Date.now();
  // Wake just after the next minute starts.
  timer = setTimeout(
    () => {
      schedule();
      for (const l of listeners) l();
    },
    60_000 - (now % 60_000) + 50,
  );
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) {
    schedule();
    // Coming back to a background tab: catch up immediately.
    document.addEventListener("visibilitychange", onVisible);
  }
  return () => {
    listeners.delete(listener);
    if (!listeners.size) {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    }
  };
}

function onVisible() {
  if (document.visibilityState !== "visible") return;
  clearTimeout(timer);
  schedule();
  for (const l of listeners) l();
}

export function useNow(): number | null {
  return useSyncExternalStore(
    subscribe,
    () => now || null,
    () => null,
  );
}

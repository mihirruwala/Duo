"use client";

import { useEffect, useRef, useState } from "react";

/** 0..1 for v between a and b, clamped. */
export const span = (v: number, a: number, b: number) => Math.min(1, Math.max(0, (v - a) / (b - a)));
/** Smoothstep-ish ease for scrubbed values. */
export const ease = (t: number) => t * t * (3 - 2 * t);

/** True after mount when the visitor asked for reduced motion. */
export function useReducedMotion() {
  const [still, setStill] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setStill(mq.matches);
    const t = setTimeout(sync, 0);
    mq.addEventListener("change", sync);
    return () => {
      clearTimeout(t);
      mq.removeEventListener("change", sync);
    };
  }, []);
  return still;
}

/**
 * Calls `onProgress(p)` with how far a tall section has been scrolled through (0 when its top meets the
 * viewport top, 1 when its bottom meets the viewport bottom). One rAF per frame at most; nothing re-renders.
 */
export function useScrollProgress<T extends HTMLElement>(onProgress: (p: number) => void, enabled = true) {
  const ref = useRef<T>(null);
  const cb = useRef(onProgress);
  useEffect(() => {
    cb.current = onProgress;
  });
  useEffect(() => {
    const el = ref.current;
    if (!el || !enabled) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const range = r.height - window.innerHeight;
      cb.current(range <= 0 ? 1 : span(-r.top, 0, range));
    };
    const request = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request);
    return () => {
      window.removeEventListener("scroll", request);
      window.removeEventListener("resize", request);
      cancelAnimationFrame(raf);
    };
  }, [enabled]);
  return ref;
}

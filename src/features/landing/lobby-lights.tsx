"use client";

import { useEffect, useRef, useState } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { z } from "zod";
import { isConfigured } from "@/lib/env";
import { getBrowserClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

/**
 * Two lights, live: if someone else is reading this page right now, you see their light (a violet glow
 * where their pointer is) and they see yours (coral). Anonymous: a random id per visit, a position, nothing
 * else. Desktop pointers only. One other visitor at a time, so it stays "two". Off with one click,
 * remembered on this device. If the channel can't be joined, nothing shows.
 *
 * Only the two visitors who have been here longest keep the channel. Anyone who arrives while two are
 * already here leaves it straight away: every move is broadcast to everyone on the topic, so a busy
 * day would otherwise cost (visitors squared) realtime messages.
 */

const TOPIC = "landing:lobby";
const OFF_KEY = "duo:lobby-off";
const move = z.object({ id: z.string().regex(/^[a-z0-9]{6,16}$/), x: z.number().min(0).max(1), y: z.number().min(0).max(1) });

const PAIR = 2;
const presenceMeta = z.object({ at: z.number() }).partial();

type Pos = { x: number; y: number }; // x: share of viewport width, y: share of page height

export function LobbyLights() {
  const [enabled, setEnabled] = useState(false);
  const [other, setOther] = useState<string | null>(null);
  const [them, setThem] = useState<Pos | null>(null);
  const [me, setMe] = useState<{ x: number; y: number } | null>(null);
  const [found, setFound] = useState(false);
  const [scroll, setScroll] = useState(0);
  const idRef = useRef("");

  // Only desktops with a real pointer, only if not switched off, only with a backend.
  useEffect(() => {
    let off = false;
    try {
      off = localStorage.getItem(OFF_KEY) === "1";
    } catch {}
    const fine = window.matchMedia("(pointer: fine) and (min-width: 900px)").matches;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (fine && !still && !off && isConfigured()) {
      const t = setTimeout(() => setEnabled(true), 0);
      return () => clearTimeout(t);
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const id = (idRef.current ||= Math.random().toString(36).slice(2, 12).padEnd(6, "0"));
    const supabase = getBrowserClient();
    let channel: RealtimeChannel | null = supabase.channel(TOPIC, { config: { private: true, presence: { key: id } } });
    let partner: string | null = null;

    const pick = () => {
      // Oldest first; ties broken by id so every visitor computes the same order.
      const ranked = Object.entries(channel?.presenceState() ?? {})
        .map(([k, metas]) => ({ k, at: presenceMeta.safeParse(metas[0]).data?.at ?? Number.MAX_SAFE_INTEGER }))
        .sort((a, b) => a.at - b.at || (a.k < b.k ? -1 : a.k > b.k ? 1 : 0))
        .map((e) => e.k);
      const mine = ranked.indexOf(id);
      if (mine === -1) return; // our own presence hasn't synced yet
      if (mine >= PAIR) {
        setEnabled(false); // two are already here: leave the channel (cleanup below removes it)
        return;
      }
      const next = ranked.slice(0, PAIR).find((k) => k !== id) ?? null;
      if (next !== partner) {
        partner = next;
        setOther(next);
        setThem(null);
      }
    };

    channel
      .on("presence", { event: "sync" }, pick)
      .on("broadcast", { event: "move" }, ({ payload }) => {
        const m = move.safeParse(payload);
        if (m.success && m.data.id === partner) setThem({ x: m.data.x, y: m.data.y });
      })
      .subscribe((status) => {
        if (status === "SUBSCRIBED") void channel?.track({ at: Date.now() });
      });

    let last = 0;
    const onMove = (e: PointerEvent) => {
      setMe({ x: e.clientX, y: e.clientY });
      const now = performance.now();
      if (now - last < 80 || !partner) return;
      last = now;
      const doc = document.documentElement.scrollHeight;
      void channel?.send({
        type: "broadcast",
        event: "move",
        payload: { id, x: e.clientX / window.innerWidth, y: (window.scrollY + e.clientY) / doc },
      });
    };
    const onScroll = () => setScroll(window.scrollY);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("scroll", onScroll);
      if (channel) void supabase.removeChannel(channel);
      channel = null;
    };
  }, [enabled]);

  // Where their light is on my screen (or which edge it's beyond).
  let theirs: { x: number; y: number; edge: "above" | "below" | null } | null = null;
  if (other && them && typeof window !== "undefined") {
    const docY = them.y * document.documentElement.scrollHeight - scroll;
    const x = them.x * window.innerWidth;
    theirs =
      docY < 0
        ? { x, y: 28, edge: "above" }
        : docY > window.innerHeight
          ? { x, y: window.innerHeight - 28, edge: "below" }
          : { x, y: docY, edge: null };
  }
  const close = !!(theirs && !theirs.edge && me && Math.hypot(theirs.x - me.x, theirs.y - me.y) < 48);
  useEffect(() => {
    if (!close) return;
    const t1 = setTimeout(() => setFound(true), 0);
    const t2 = setTimeout(() => setFound(false), 1800);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [close]);

  if (!enabled) return null;

  const turnOff = () => {
    try {
      localStorage.setItem(OFF_KEY, "1");
    } catch {}
    setEnabled(false);
  };

  return (
    <>
      {theirs && (
        <svg className="pointer-events-none fixed inset-0 z-40 size-full" aria-hidden>
          <defs>
            <linearGradient
              id="duo-thread"
              gradientUnits="userSpaceOnUse"
              x1={me?.x ?? 0}
              y1={me?.y ?? 0}
              x2={theirs.x}
              y2={theirs.y}
            >
              <stop offset="0" stopColor="oklch(0.74 0.165 30)" />
              <stop offset="1" stopColor="oklch(0.72 0.15 292)" />
            </linearGradient>
          </defs>
          {me && !theirs.edge && (
            <line
              x1={me.x}
              y1={me.y}
              x2={theirs.x}
              y2={theirs.y}
              stroke="url(#duo-thread)"
              strokeWidth="1.5"
              strokeDasharray="2 6"
              opacity="0.6"
            />
          )}
        </svg>
      )}
      {theirs && (
        <div
          className="pointer-events-none fixed z-40 -translate-x-1/2 -translate-y-1/2 transition-[left,top] duration-150 ease-out"
          style={{ left: theirs.x, top: theirs.y }}
          aria-hidden
        >
          <span className="block size-5 rounded-full bg-violet shadow-[0_0_30px_8px_oklch(0.72_0.15_292/70%)]" />
          {theirs.edge && (
            <span className="absolute top-1/2 left-6 -translate-y-1/2 rounded-full bg-black/60 px-2 py-0.5 font-mono text-[10px] tracking-widest whitespace-nowrap text-cream/80 uppercase">
              {theirs.edge === "above" ? "↑ someone's up here" : "↓ someone's down here"}
            </span>
          )}
        </div>
      )}
      {me && theirs && (
        <span
          className="pointer-events-none fixed z-40 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-coral shadow-[0_0_24px_6px_oklch(0.74_0.165_30/60%)]"
          style={{ left: me.x, top: me.y }}
          aria-hidden
        />
      )}
      {found && (
        <div className="pointer-events-none fixed inset-x-0 top-24 z-50 flex justify-center" role="status">
          <span className="animate-[duo-fade-up_.4s_ease-out_both] rounded-full bg-duo-gradient px-4 py-1.5 font-semibold text-ink-0 shadow-xl">
            You found each other 💗
          </span>
        </div>
      )}
      <div
        className={cn("fixed right-4 bottom-4 z-40 transition-opacity", other ? "opacity-100" : "pointer-events-none opacity-0")}
      >
        <div className="flex items-center gap-2 rounded-full border border-white/10 bg-ink-1/85 py-1.5 pr-1.5 pl-3 text-xs text-cream/80 shadow-xl backdrop-blur">
          <span className="size-2 animate-pulse rounded-full bg-violet" aria-hidden />
          Someone else is reading this right now. That violet light is them.
          <button
            type="button"
            onClick={turnOff}
            className="rounded-full px-2 py-1 text-cream/60 hover:bg-white/10 hover:text-cream"
          >
            Hide
          </button>
        </div>
      </div>
    </>
  );
}

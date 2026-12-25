"use client";

import { useCallback, useEffect, useEffectEvent, useRef, useState } from "react";
import { useRoomContext } from "@livekit/components-react";
import { RoomEvent, type RemoteParticipant } from "livekit-client";
import { Check, Eraser, Trash2, Undo2 } from "lucide-react";
import { toast } from "sonner";
import { haptic } from "@/lib/haptics";
import { countInCall } from "../call-summary";
import { cn } from "@/lib/utils";
import {
  applyDraw,
  chunkPoints,
  DRAW_COLORS,
  DRAW_SIZES,
  DRAW_TOPIC,
  encodeDraw,
  ERASER_SIZES,
  parseDraw,
  type DrawMessage,
  type Stroke,
} from "@/shared/draw";

/**
 * Draw together: either person opens a shared canvas over the call; both see every stroke as it's drawn.
 * Opening, closing and clearing are shared; undo takes back your own last stroke
 * for both. The eraser is a stroke too, so undo brings back what it rubbed out.
 */
export function useDrawTogether() {
  const room = useRoomContext();
  const [open, setOpen] = useState(false);
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [color, setColor] = useState(0);
  const [size, setSize] = useState(1);
  const [erasing, setErasing] = useState(false);

  const publish = useCallback(
    (m: DrawMessage) =>
      room.localParticipant.publishData(encodeDraw(m), { reliable: true, topic: DRAW_TOPIC }).catch(() => undefined),
    [room],
  );
  const apply = useCallback((m: DrawMessage, mine: boolean) => setStrokes((s) => applyDraw(s, m, mine)), []);

  const start = useCallback(() => {
    setOpen(true);
    setErasing(false);
    countInCall("drawings");
    void publish({ v: 1, t: "open" });
  }, [publish]);
  const close = useCallback(() => {
    setOpen(false);
    setStrokes([]);
    void publish({ v: 1, t: "close" });
  }, [publish]);
  const clear = useCallback(() => {
    apply({ v: 1, t: "clear" }, true);
    void publish({ v: 1, t: "clear" });
  }, [apply, publish]);
  const undo = useCallback(() => {
    const last = [...strokes].reverse().find((s) => s.mine);
    if (!last) return;
    apply({ v: 1, t: "undo", id: last.id }, true);
    void publish({ v: 1, t: "undo", id: last.id });
  }, [apply, publish, strokes]);

  /** Local strokes: points are drawn at once and sent in small batches while the finger moves. */
  const send = useCallback(
    (id: string, points: number[], board: { width: number; height: number }) => {
      const part = (length: number) => Math.min(10_000, Math.max(1, Math.round((ERASER_SIZES[size]! / length) * 10_000)));
      for (const p of chunkPoints(points)) {
        const m: DrawMessage = erasing
          ? { v: 1, t: "erase", id, s: size, w: part(board.width), h: part(board.height), p }
          : { v: 1, t: "seg", id, c: color, s: size, p };
        apply(m, true);
        void publish(m);
      }
    },
    [apply, color, erasing, publish, size],
  );

  const onData = useEffectEvent((payload: Uint8Array, from: RemoteParticipant) => {
    const m = parseDraw(payload);
    if (!m) return;
    if (m.t === "open") {
      setOpen((wasOpen) => {
        if (wasOpen) return true;
        setErasing(false);
        toast(`${from.name || "Your person"} started drawing ✏️`, { id: "draw-open" });
        return true;
      });
    } else if (m.t === "close") {
      setOpen(false);
      setStrokes([]);
    } else apply(m, false);
  });

  useEffect(() => {
    const handler = (payload: Uint8Array, participant?: RemoteParticipant, _k?: unknown, topic?: string) => {
      if (topic === DRAW_TOPIC && participant) onData(payload, participant);
    };
    room.on(RoomEvent.DataReceived, handler);
    return () => {
      room.off(RoomEvent.DataReceived, handler);
    };
  }, [room]);

  return { open, start, close, clear, undo, strokes, color, setColor, size, setSize, erasing, setErasing, send };
}

export type DrawTogether = ReturnType<typeof useDrawTogether>;

export function DrawTogetherOverlay({ draw }: { draw: DrawTogether }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const current = useRef<{ id: string; pending: number[]; last: number } | null>(null);
  const counter = useRef(0);
  const ring = useRef<HTMLDivElement>(null);

  // Redraw everything whenever strokes or the size change. Strokes are few; this stays cheap.
  const redraw = useCallback(() => {
    const c = canvasRef.current;
    if (!c) return;
    const dpr = window.devicePixelRatio || 1;
    const { width, height } = c.getBoundingClientRect();
    if (c.width !== Math.round(width * dpr) || c.height !== Math.round(height * dpr)) {
      c.width = Math.round(width * dpr);
      c.height = Math.round(height * dpr);
    }
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (const s of draw.strokes) {
      if (s.erase) {
        // Lines are the same thickness on every screen, so never rub out less than this screen's own eraser.
        const w = Math.max((s.erase.w / 10_000) * width, ERASER_SIZES[s.s] ?? 36);
        const h = Math.max((s.erase.h / 10_000) * height, ERASER_SIZES[s.s] ?? 36);
        ctx.save();
        ctx.globalCompositeOperation = "destination-out";
        ctx.shadowColor = "transparent";
        ctx.strokeStyle = "#000";
        ctx.scale(w, h);
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let i = 0; i < s.p.length; i += 2) {
          const x = ((s.p[i]! / 10_000) * width) / w;
          const y = ((s.p[i + 1]! / 10_000) * height) / h;
          if (i === 0) ctx.moveTo(x, y);
          // The first point again, a hair away, so a single tap rubs out a dot.
          ctx.lineTo(x + (i === 0 ? 0.001 : 0), y);
        }
        ctx.stroke();
        ctx.restore();
        continue;
      }
      ctx.strokeStyle = DRAW_COLORS[s.c] ?? "#fff";
      ctx.lineWidth = DRAW_SIZES[s.s] ?? 6;
      ctx.shadowColor = "rgba(0,0,0,.35)";
      ctx.shadowBlur = 3;
      ctx.beginPath();
      for (let i = 0; i < s.p.length; i += 2) {
        const x = (s.p[i]! / 10_000) * width;
        const y = (s.p[i + 1]! / 10_000) * height;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      if (s.p.length === 2) ctx.lineTo((s.p[0]! / 10_000) * width + 0.1, (s.p[1]! / 10_000) * height);
      ctx.stroke();
    }
  }, [draw.strokes]);

  useEffect(() => {
    if (!draw.open) return;
    const raf = requestAnimationFrame(redraw);
    return () => cancelAnimationFrame(raf);
  }, [draw.open, redraw]);
  useEffect(() => {
    if (!draw.open) return;
    window.addEventListener("resize", redraw);
    return () => window.removeEventListener("resize", redraw);
  }, [draw.open, redraw]);

  if (!draw.open) return null;

  const point = (e: React.PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = Math.round(Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * 10_000);
    const y = Math.round(Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) * 10_000);
    return [x, y];
  };
  /** Shows how much the eraser takes, under the mouse or finger. */
  const moveRing = (e: React.PointerEvent | null) => {
    const el = ring.current;
    if (!el) return;
    el.style.opacity = e ? "1" : "0";
    if (!e) return;
    const r = e.currentTarget.getBoundingClientRect();
    el.style.transform = `translate(${e.clientX - r.left}px, ${e.clientY - r.top}px) translate(-50%, -50%)`;
  };
  const flush = (force = false) => {
    const cur = current.current;
    if (!cur || cur.pending.length < 2) return;
    if (!force && Date.now() - cur.last < 40) return;
    const batch = cur.pending;
    draw.send(cur.id, batch, canvasRef.current!.getBoundingClientRect());
    cur.pending = [];
    cur.last = Date.now();
  };

  return (
    <div className="fixed inset-x-0 top-0 bottom-28 z-[30] sm:bottom-24" data-testid="draw-layer">
      <canvas
        ref={canvasRef}
        className={cn("size-full touch-none", draw.erasing ? "cursor-none" : "cursor-crosshair")}
        aria-label="Shared drawing. Draw with your finger or mouse."
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          moveRing(e);
          current.current = { id: `${Date.now().toString(36)}-${counter.current++}`, pending: point(e), last: 0 };
          flush(true);
        }}
        onPointerMove={(e) => {
          moveRing(e);
          if (!current.current) return;
          current.current.pending.push(...point(e));
          flush();
        }}
        onPointerLeave={() => moveRing(null)}
        onPointerUp={(e) => {
          if (e.pointerType !== "mouse") moveRing(null);
          flush(true);
          current.current = null;
        }}
        onPointerCancel={() => {
          flush(true);
          current.current = null;
          moveRing(null);
        }}
      />
      {draw.erasing && (
        <div
          ref={ring}
          aria-hidden
          className="pointer-events-none absolute top-0 left-0 rounded-full border-2 border-white opacity-0 outline-1 outline-black/70"
          style={{ width: ERASER_SIZES[draw.size], height: ERASER_SIZES[draw.size] }}
        />
      )}
      <div
        className="absolute top-[max(4.5rem,calc(env(safe-area-inset-top)+3.5rem))] left-1/2 flex w-max max-w-[calc(100vw-1.5rem)] -translate-x-1/2 flex-wrap items-center justify-center gap-1 paper rounded-2xl bg-paper p-2"
        role="toolbar"
        aria-label="Drawing tools"
      >
        {DRAW_COLORS.map((c, i) => (
          <button
            key={c}
            type="button"
            aria-label={`Colour ${i + 1}`}
            aria-pressed={!draw.erasing && draw.color === i}
            onClick={() => {
              draw.setColor(i);
              draw.setErasing(false);
              haptic("light");
            }}
            className={cn(
              "size-7 rounded-full border-2 transition-transform max-sm:size-6",
              !draw.erasing && draw.color === i ? "scale-110 border-foreground" : "border-transparent",
            )}
            style={{ background: c }}
          />
        ))}
        <button
          type="button"
          aria-label="Eraser"
          aria-pressed={draw.erasing}
          onClick={() => {
            draw.setErasing(!draw.erasing);
            haptic("light");
          }}
          className={cn(
            "ml-1 grid size-7 place-items-center rounded-lg",
            draw.erasing ? "bg-foreground text-background" : "hover:bg-ink-3",
          )}
        >
          <Eraser className="size-4" />
        </button>
        <span className="mx-1 h-6 w-px bg-border" aria-hidden />
        {DRAW_SIZES.map((s, i) => (
          <button
            key={s}
            type="button"
            aria-label={["Thin", "Medium", "Thick"][i]}
            aria-pressed={draw.size === i}
            onClick={() => draw.setSize(i)}
            className={cn("grid size-7 place-items-center rounded-lg", draw.size === i ? "bg-ink-3" : "hover:bg-ink-3")}
          >
            <span className="rounded-full bg-foreground" style={{ width: s / 1.5 + 2, height: s / 1.5 + 2 }} />
          </button>
        ))}
        <span className="mx-1 h-6 w-px bg-border" aria-hidden />
        <button
          type="button"
          aria-label="Undo"
          onClick={draw.undo}
          className="grid size-7 place-items-center rounded-lg hover:bg-ink-3"
        >
          <Undo2 className="size-4" />
        </button>
        <button
          type="button"
          aria-label="Clear for both"
          onClick={draw.clear}
          className="grid size-7 place-items-center rounded-lg hover:bg-ink-3"
        >
          <Trash2 className="size-4" />
        </button>
        <button
          type="button"
          onClick={draw.close}
          className="ml-1 flex h-7 items-center gap-1 rounded-lg bg-primary px-2.5 text-xs font-semibold text-primary-foreground"
        >
          <Check className="size-3.5" /> Done
        </button>
      </div>
    </div>
  );
}

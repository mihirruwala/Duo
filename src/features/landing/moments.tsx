"use client";

import { useEffect, useRef, useState } from "react";
import { MousePointer2, Pause, Play } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * The features as things you can do on the page, not cards about them. Each is a tiny, self-contained
 * imitation of the real thing (nothing is sent anywhere).
 */
export function Moments() {
  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-24 sm:px-6 sm:py-32" aria-labelledby="moments-title">
      <p className="font-mono text-xs tracking-[0.3em] text-cream/50 uppercase">Try the little things</p>
      <h2
        id="moments-title"
        className="mt-3 max-w-3xl font-display text-[clamp(2.25rem,5.5vw,4.75rem)] leading-[0.95] font-extrabold tracking-[-0.03em]"
      >
        Small moments, <span className="text-gradient">felt on both sides.</span>
      </h2>
      <div className="mt-14 grid gap-5 md:grid-cols-2">
        <Card n="01" title="React with a 💗" body="React to their message. The heart lands on their screen at the same moment.">
          <HeartDemo />
        </Card>
        <Card n="02" title="Draw on the call" body="Scribble over the video. Your stroke appears on their screen as you draw it.">
          <DrawDemo />
        </Card>
        <Card
          n="03"
          title="Hand over the mouse"
          body="Share a tab and let them click for you, only after you say yes. Take it back in one tap."
        >
          <MouseDemo />
        </Card>
        <Card n="04" title="Watch together" body="Press play once. It plays for both of you, to the second.">
          <WatchDemo />
        </Card>
      </div>
    </section>
  );
}

function Card({ n, title, body, children }: { n: string; title: string; body: string; children: React.ReactNode }) {
  return (
    <article className="group/card relative flex flex-col overflow-hidden rounded-[2rem] border border-white/10 bg-ink-1/80 transition-colors hover:border-white/20">
      <div className="relative h-72 overflow-hidden border-b border-white/10 bg-[radial-gradient(120%_90%_at_50%_0%,oklch(0.24_0.04_300),oklch(0.15_0.02_300))] sm:h-80">
        {children}
      </div>
      <div className="flex gap-4 p-6 sm:p-7">
        <span className="font-mono text-xs text-cream/40">{n}</span>
        <div>
          <h3 className="font-display text-2xl font-bold">{title}</h3>
          <p className="mt-1 text-cream/65">{body}</p>
        </div>
      </div>
    </article>
  );
}

/** Two phones; double-click the bubble on "your" side and a heart bursts on both. */
function HeartDemo() {
  const [bursts, setBursts] = useState<number[]>([]);
  const [reacted, setReacted] = useState(false);
  const id = useRef(0);
  const burst = () => {
    const n = id.current++;
    setReacted(true);
    setBursts((b) => [...b.slice(-4), n]);
    setTimeout(() => setBursts((b) => b.filter((x) => x !== n)), 1300);
  };
  return (
    <div className="absolute inset-0 grid grid-cols-2 gap-4 p-6">
      {(["you", "them"] as const).map((side) => (
        <div key={side} className="relative flex flex-col justify-end gap-2 rounded-3xl border border-white/10 bg-ink-0/60 p-4">
          <p className="absolute top-3 left-4 font-mono text-[10px] tracking-widest text-cream/40 uppercase">
            {side === "you" ? "Your phone" : "Their phone"}
          </p>
          <div className={cn("relative w-fit max-w-[90%]", side === "them" && "self-end")}>
            <button
              type="button"
              onClick={side === "you" ? burst : undefined}
              disabled={side === "them"}
              aria-label={side === "you" ? "React with a heart" : undefined}
              className={cn(
                "rounded-2xl px-3.5 py-2 text-left text-sm select-none",
                side === "you" ? "cursor-pointer rounded-bl-md bg-ink-3 hover:bg-ink-4" : "rounded-br-md bg-coral/20 text-cream",
              )}
            >
              made it home 🏠 miss you already
            </button>
            {reacted && (
              <span
                className={cn(
                  "absolute -bottom-3 rounded-full border border-white/10 bg-ink-2 px-1.5 text-xs",
                  side === "you" ? "-right-2" : "-left-2",
                )}
              >
                💗
              </span>
            )}
            {bursts.map((b) => (
              <span key={b} className="pointer-events-none absolute inset-0" aria-hidden>
                {Array.from({ length: 7 }, (_, i) => (
                  <span
                    key={i}
                    className="absolute top-1/2 left-1/2 animate-[duo-heart_1.2s_ease-out_forwards] text-xl"
                    style={
                      {
                        "--dx": `${Math.cos((i / 7) * Math.PI * 2) * 60}px`,
                        "--dy": `${Math.sin((i / 7) * Math.PI * 2) * 50 - 40}px`,
                        animationDelay: `${side === "them" ? 180 + i * 20 : i * 20}ms`,
                      } as React.CSSProperties
                    }
                  >
                    💗
                  </span>
                ))}
              </span>
            ))}
          </div>
          {side === "you" && <p className="text-[11px] text-cream/40">{reacted ? "Again!" : "Tap the message"}</p>}
        </div>
      ))}
    </div>
  );
}

/** Draw on the left; the same stroke appears on the right a beat later, in their view. */
function DrawDemo() {
  const mine = useRef<HTMLCanvasElement>(null);
  const theirs = useRef<HTMLCanvasElement>(null);
  const last = useRef<{ x: number; y: number } | null>(null);
  const [drawn, setDrawn] = useState(false);

  useEffect(() => {
    for (const c of [mine.current, theirs.current]) {
      if (!c) continue;
      const r = c.getBoundingClientRect();
      c.width = r.width * 2;
      c.height = r.height * 2;
      const ctx = c.getContext("2d")!;
      ctx.scale(2, 2);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.lineWidth = 6;
      ctx.strokeStyle = "#ff8a6e";
      ctx.shadowColor = "rgba(255,138,110,.6)";
      ctx.shadowBlur = 8;
    }
  }, []);

  const line = (c: HTMLCanvasElement | null, a: { x: number; y: number }, b: { x: number; y: number }) => {
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    const w = c.width / 2;
    const h = c.height / 2;
    ctx.beginPath();
    ctx.moveTo(a.x * w, a.y * h);
    ctx.lineTo(b.x * w, b.y * h);
    ctx.stroke();
  };
  const pt = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height };
  };
  const clear = () => {
    for (const c of [mine.current, theirs.current]) c?.getContext("2d")?.clearRect(0, 0, c.width, c.height);
    setDrawn(false);
  };

  return (
    <div className="absolute inset-0 grid grid-cols-2 gap-4 p-6">
      {(["you", "them"] as const).map((side) => (
        <div
          key={side}
          className="relative overflow-hidden rounded-3xl border border-white/10 bg-[radial-gradient(circle_at_50%_40%,oklch(0.32_0.06_300),oklch(0.18_0.03_300))]"
        >
          <div
            className={cn(
              "absolute top-1/2 left-1/2 grid size-20 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full font-display text-3xl font-extrabold text-ink-0",
              side === "you" ? "bg-violet/80" : "bg-coral/80",
            )}
            aria-hidden
          >
            {side === "you" ? "T" : "Y"}
          </div>
          <canvas
            ref={side === "you" ? mine : theirs}
            className={cn("absolute inset-0 size-full", side === "you" ? "cursor-crosshair touch-none" : "pointer-events-none")}
            aria-label={side === "you" ? "Draw here" : undefined}
            aria-hidden={side === "them"}
            onPointerDown={
              side === "you"
                ? (e) => {
                    e.currentTarget.setPointerCapture(e.pointerId);
                    last.current = pt(e);
                    setDrawn(true);
                  }
                : undefined
            }
            onPointerMove={
              side === "you"
                ? (e) => {
                    const a = last.current;
                    if (!a) return;
                    const b = pt(e);
                    line(mine.current, a, b);
                    setTimeout(() => line(theirs.current, a, b), 140);
                    last.current = b;
                  }
                : undefined
            }
            onPointerUp={() => (last.current = null)}
          />
          <p className="pointer-events-none absolute top-3 left-4 font-mono text-[10px] tracking-widest text-cream/50 uppercase">
            {side === "you" ? "You see them" : "They see you"}
          </p>
          {side === "you" && !drawn && (
            <p className="pointer-events-none absolute inset-x-0 bottom-4 text-center text-xs text-cream/60">Draw here ✏️</p>
          )}
          {side === "them" && drawn && (
            <button
              type="button"
              onClick={clear}
              className="absolute right-3 bottom-3 rounded-full bg-black/40 px-2.5 py-1 text-xs text-cream/80 hover:bg-black/60"
            >
              Clear
            </button>
          )}
        </div>
      ))}
    </div>
  );
}

/** A tab you've shared; hover hands the pointer to them (it turns violet), "Take back" returns it. */
function MouseDemo() {
  const [state, setState] = useState<"you" | "asking" | "them">("you");
  const [pos, setPos] = useState({ x: 0.5, y: 0.55 });
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (state !== "them") return;
    // Their pointer wanders to the button they want you to press.
    const path = [
      { x: 0.25, y: 0.45 },
      { x: 0.55, y: 0.5 },
      { x: 0.68, y: 0.72 },
    ];
    let i = 0;
    const t = setInterval(() => {
      setPos(path[i % path.length]!);
      i++;
    }, 900);
    return () => clearInterval(t);
  }, [state]);

  return (
    <div ref={box} className="absolute inset-0 p-6">
      <div className="relative h-full overflow-hidden rounded-3xl border border-white/10 bg-ink-0/70">
        <div className="flex items-center gap-1.5 border-b border-white/10 px-4 py-2.5" aria-hidden>
          <span className="size-2.5 rounded-full bg-white/15" />
          <span className="size-2.5 rounded-full bg-white/15" />
          <span className="size-2.5 rounded-full bg-white/15" />
          <span className="ml-3 h-4 flex-1 rounded-full bg-white/5" />
        </div>
        <div className="space-y-2.5 p-5" aria-hidden>
          <span className="block h-3 w-2/3 rounded-full bg-white/10" />
          <span className="block h-3 w-1/2 rounded-full bg-white/10" />
          <span className="mt-5 inline-block rounded-xl bg-sky-400/25 px-4 py-2 text-xs font-semibold text-sky-200">
            Book tickets
          </span>
        </div>

        {state === "them" && (
          <MousePointer2
            className="absolute size-7 fill-violet text-ink-0 drop-shadow-[0_0_12px_oklch(0.72_0.15_292)] transition-[left,top] duration-700 ease-in-out"
            style={{ left: `${pos.x * 100}%`, top: `${pos.y * 100}%` }}
            aria-hidden
          />
        )}

        <div className="absolute inset-x-4 bottom-4 flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-ink-2/90 p-2.5 pl-4 backdrop-blur">
          <p className="text-sm" aria-live="polite">
            {state === "you" && "You're sharing this tab."}
            {state === "asking" && "Let Them click and type in this tab?"}
            {state === "them" && (
              <>
                <span className="font-semibold text-violet">Them</span> is driving
              </>
            )}
          </p>
          {state === "you" && (
            <button
              type="button"
              onClick={() => setState("asking")}
              className="rounded-xl bg-ink-3 px-3 py-1.5 text-sm font-semibold hover:bg-ink-4"
            >
              They ask for control
            </button>
          )}
          {state === "asking" && (
            <span className="flex gap-1.5">
              <button type="button" onClick={() => setState("you")} className="rounded-xl px-3 py-1.5 text-sm hover:bg-ink-3">
                No
              </button>
              <button
                type="button"
                onClick={() => setState("them")}
                className="rounded-xl bg-coral px-3 py-1.5 text-sm font-semibold text-ink-0"
              >
                Allow
              </button>
            </span>
          )}
          {state === "them" && (
            <button
              type="button"
              onClick={() => setState("you")}
              className="rounded-xl bg-danger px-3 py-1.5 text-sm font-semibold text-ink-0"
            >
              Take back
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/** Two players; one play button; both progress bars move together. */
function WatchDemo() {
  const [playing, setPlaying] = useState(false);
  const [t, setT] = useState(0.18);
  useEffect(() => {
    if (!playing) return;
    const i = setInterval(() => setT((x) => (x >= 1 ? 0 : x + 0.004)), 50);
    return () => clearInterval(i);
  }, [playing]);
  const time = (x: number) => {
    const s = Math.round(x * 596);
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  };
  return (
    <div className="absolute inset-0 flex flex-col gap-3 p-6">
      <div className="grid flex-1 grid-cols-2 gap-4">
        {(["Mumbai", "Toronto"] as const).map((city) => (
          <div
            key={city}
            className="relative overflow-hidden rounded-3xl border border-white/10 bg-[linear-gradient(160deg,oklch(0.45_0.1_250),oklch(0.25_0.06_300))]"
          >
            <div
              className="absolute inset-0 bg-[radial-gradient(30%_40%_at_70%_35%,oklch(0.85_0.12_85/70%),transparent),radial-gradient(60%_30%_at_30%_100%,oklch(0.4_0.1_150/80%),transparent)] transition-transform duration-[2000ms] ease-linear"
              style={{ transform: `translateX(${-t * 30}%) scale(1.6)` }}
              aria-hidden
            />
            <p className="absolute top-3 left-4 font-mono text-[10px] tracking-widest text-cream/80 uppercase">{city}</p>
            <div className="absolute inset-x-3 bottom-3">
              <div className="h-1 overflow-hidden rounded-full bg-white/25">
                <div className="h-full bg-cream" style={{ width: `${t * 100}%` }} />
              </div>
              <p className="mt-1 font-mono text-[10px] text-cream/80 tabular-nums">{time(t)} / 9:56</p>
            </div>
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={() => setPlaying((p) => !p)}
        className="mx-auto flex items-center gap-2 rounded-full bg-cream px-5 py-2 text-sm font-bold text-ink-0 transition-transform active:scale-95"
      >
        {playing ? <Pause className="size-4" /> : <Play className="size-4" />} {playing ? "Pause for both" : "Play for both"}
      </button>
    </div>
  );
}

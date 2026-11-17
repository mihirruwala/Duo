"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Clapperboard, PenLine, SendHorizontal, SmilePlus } from "lucide-react";
import { Wordmark } from "@/components/brand/logo";
import { cn } from "@/lib/utils";

/**
 * Try DUO without an account: a pretend room with Sam, who answers from a script. Nothing leaves the
 * browser. Four guided steps: say hi, send a 💗, draw together, watch together.
 */

type Msg = { id: number; from: "you" | "sam"; text: string; heart?: boolean };
type Step = "hi" | "heart" | "draw" | "watch" | "done";
const STEPS: { id: Step; label: string }[] = [
  { id: "hi", label: "Say hi to Sam" },
  { id: "heart", label: "Tap Sam's message to send a 💗" },
  { id: "draw", label: "Draw on the call" },
  { id: "watch", label: "Watch something together" },
];
const SAM_SMALLTALK = ["haha same", "wait really? 😂", "okay that's cute", "tell me everything", "brb making chai ☕"];

export function TryRoom() {
  const [msgs, setMsgs] = useState<Msg[]>([
    { id: 0, from: "sam", text: "hey!! you made it 👋" },
    { id: 1, from: "sam", text: "this is a pretend room. I'm Sam, I'll show you around" },
  ]);
  const [typing, setTyping] = useState(false);
  const [step, setStep] = useState<Step>("hi");
  const [draft, setDraft] = useState("");
  const [floating, setFloating] = useState<{ id: number; emoji: string; x: number; who: string }[]>([]);
  const [drawing, setDrawing] = useState(false);
  const [watching, setWatching] = useState(false);
  const nextId = useRef(2);
  const talk = useRef(0);
  const listRef = useRef<HTMLOListElement>(null);

  const samSays = useCallback((text: string, delay = 900) => {
    setTyping(true);
    return new Promise<void>((r) =>
      setTimeout(() => {
        setTyping(false);
        setMsgs((m) => [...m, { id: nextId.current++, from: "sam", text }]);
        r();
      }, delay),
    );
  }, []);

  const float = useCallback((emoji: string, who: string) => {
    const id = nextId.current++;
    setFloating((f) => [...f.slice(-12), { id, emoji, who, x: 15 + Math.random() * 70 }]);
    setTimeout(() => setFloating((f) => f.filter((x) => x.id !== id)), 3000);
  }, []);

  useEffect(() => {
    listRef.current?.lastElementChild?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [msgs, typing]);

  const send = async () => {
    const text = draft.trim();
    if (!text) return;
    setDraft("");
    setMsgs((m) => [...m, { id: nextId.current++, from: "you", text }]);
    if (step === "hi") {
      await samSays("hiii 🥹");
      await samSays("now tap this message to send it a 💗", 1100);
      setStep("heart");
    } else {
      await samSays(SAM_SMALLTALK[talk.current++ % SAM_SMALLTALK.length]!);
    }
  };

  const heart = async (id: number) => {
    setMsgs((m) => m.map((x) => (x.id === id ? { ...x, heart: !x.heart } : x)));
    float("💗", "You");
    if (step === "heart") {
      setStep("draw");
      setTimeout(() => float("💗", "Sam"), 700);
      await samSays("💗 right back");
      await samSays("now draw something on the call, I'll draw too ✏️ (pen button below)", 1000);
    }
  };

  const doneDrawing = async () => {
    if (step !== "draw") return;
    setStep("watch");
    await samSays("okay that's art 🎨", 1600);
    await samSays("last one: press Watch together, it plays for both of us", 900);
  };

  const startWatch = async () => {
    setDrawing(false);
    setWatching(true);
    if (step === "watch") {
      setTimeout(() => float("🍿", "Sam"), 1800);
      await samSays("popcorn ready 🍿", 1200);
      setTimeout(() => setStep("done"), 1500);
    }
  };

  const index = STEPS.findIndex((s) => s.id === step);

  return (
    <div className="flex h-dvh flex-col bg-[oklch(0.13_0.02_300)]">
      <header className="flex items-center justify-between gap-3 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 sm:px-6">
        <Link href="/" aria-label="DUO home">
          <Wordmark size="sm" />
        </Link>
        <p className="hidden items-center gap-2 rounded-full border border-white/10 bg-black/20 px-3 py-1 font-mono text-[11px] tracking-widest text-cream/60 uppercase sm:flex">
          <span className="size-1.5 rounded-full bg-sun" /> Pretend room · nothing is sent
        </p>
        <Link
          href="/sign-up?next=/home"
          className="rounded-full bg-cream px-3.5 py-1.5 text-sm font-semibold text-ink-0 hover:bg-white"
        >
          Make a real room
        </Link>
      </header>

      <div className="grid min-h-0 flex-1 gap-3 px-3 pb-3 sm:px-6 sm:pb-6 lg:grid-cols-[1fr_380px]">
        {/* The call */}
        <section
          className="relative min-h-[42dvh] overflow-hidden rounded-[2rem] border border-white/10"
          aria-label="Call with Sam"
        >
          {watching ? (
            <FakeFilm />
          ) : (
            <div className="absolute inset-0 bg-[radial-gradient(70%_80%_at_50%_40%,oklch(0.42_0.1_292),oklch(0.18_0.04_300))]">
              <div className="absolute top-1/2 left-1/2 grid size-32 -translate-x-1/2 -translate-y-1/2 animate-[duo-float_6s_ease-in-out_infinite] place-items-center rounded-full bg-violet font-display text-6xl font-extrabold text-ink-0 shadow-[0_0_80px_oklch(0.72_0.15_292/60%)]">
                S
              </div>
            </div>
          )}
          <span className="absolute bottom-4 left-4 rounded-full bg-black/45 px-3 py-1 text-sm font-semibold backdrop-blur">
            Sam
          </span>
          <div className="absolute top-4 right-4 grid size-24 place-items-center rounded-2xl border border-white/10 bg-[radial-gradient(circle_at_50%_40%,oklch(0.45_0.12_30),oklch(0.2_0.04_300))] shadow-xl sm:size-32">
            <span className="grid size-12 place-items-center rounded-full bg-coral font-display text-2xl font-extrabold text-ink-0">
              Y
            </span>
            <span className="absolute bottom-1.5 left-2 text-[11px] font-semibold text-cream/80">You</span>
          </div>

          {drawing && (
            <SharedCanvas
              onStroke={doneDrawing}
              samDraws={step === "watch" || step === "draw"}
              onClose={() => setDrawing(false)}
            />
          )}

          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
            {floating.map((f) => (
              <span
                key={f.id}
                className="absolute bottom-20 flex animate-[duo-rise_3s_ease-out_forwards] flex-col items-center"
                style={{ left: `${f.x}%` }}
              >
                <span className="text-5xl drop-shadow-lg">{f.emoji}</span>
                <span className="rounded-full bg-black/50 px-2 text-xs font-semibold text-white">{f.who}</span>
              </span>
            ))}
          </div>

          {/* Controls */}
          <div className="absolute inset-x-0 bottom-4 z-20 flex justify-center gap-2">
            <Ctl label="Send a 💗" onClick={() => float("💗", "You")}>
              <SmilePlus />
            </Ctl>
            <Ctl
              label={drawing ? "Stop drawing" : "Draw together"}
              on={drawing}
              pulse={step === "draw" && !drawing}
              onClick={() => setDrawing((d) => !d)}
            >
              <PenLine />
            </Ctl>
            <Ctl
              label={watching ? "Stop watching" : "Watch together"}
              on={watching}
              pulse={step === "watch" && !watching}
              onClick={() => (watching ? setWatching(false) : void startWatch())}
            >
              <Clapperboard />
            </Ctl>
          </div>
        </section>

        {/* Chat */}
        <section
          className="flex min-h-0 flex-col overflow-hidden rounded-[2rem] border border-white/10 bg-ink-1/70"
          aria-label="Chat with Sam"
        >
          <div className="border-b border-white/10 px-5 py-3">
            <p className="font-bold">Sam</p>
            <p className="text-xs text-mint">{typing ? "typing…" : "In the room"}</p>
          </div>
          <ol ref={listRef} className="flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto px-4 py-4" aria-live="polite">
            {msgs.map((m) => (
              <li
                key={m.id}
                className={cn(
                  "flex animate-[duo-bubble-in_.35s_cubic-bezier(.2,.9,.3,1.2)_both]",
                  m.from === "you" ? "justify-end" : "justify-start",
                )}
              >
                <div className="group/b relative max-w-[85%]">
                  <button
                    type="button"
                    disabled={m.from === "you"}
                    onClick={() => void heart(m.id)}
                    className={cn(
                      "rounded-2xl px-3.5 py-2 text-left text-[15px] leading-snug",
                      m.from === "you" ? "rounded-br-md bg-coral/20 text-cream" : "rounded-bl-md bg-ink-3 hover:bg-ink-4",
                      m.from === "sam" &&
                        step === "heart" &&
                        m.id === msgs.filter((x) => x.from === "sam").at(-1)?.id &&
                        "ring-2 ring-coral/70",
                    )}
                    aria-label={m.from === "sam" ? `${m.text}. React with a heart` : undefined}
                  >
                    {m.text}
                  </button>
                  {m.heart && (
                    <span className="absolute -right-2 -bottom-3 animate-[duo-chip-pop_.4s_ease-out] rounded-full border border-white/10 bg-ink-2 px-1.5 text-xs">
                      💗
                    </span>
                  )}
                </div>
              </li>
            ))}
            {typing && (
              <li className="flex gap-1 self-start rounded-2xl bg-ink-3 px-3.5 py-3" aria-label="Sam is typing">
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    className="size-1.5 animate-bounce rounded-full bg-cream/60"
                    style={{ animationDelay: `${i * 120}ms` }}
                  />
                ))}
              </li>
            )}
          </ol>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void send();
            }}
            className="flex items-center gap-2 border-t border-white/10 p-3"
          >
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={step === "hi" ? "Say hi to Sam" : "Message Sam"}
              aria-label="Message Sam"
              maxLength={200}
              className="h-11 min-w-0 flex-1 rounded-2xl bg-ink-2 px-4 text-base outline-none placeholder:text-cream/40 focus:ring-2 focus:ring-coral/60"
            />
            <button
              type="submit"
              aria-label="Send"
              className="grid size-11 place-items-center rounded-2xl bg-coral text-ink-0 active:scale-95"
            >
              <SendHorizontal className="size-5" />
            </button>
          </form>
        </section>
      </div>

      {/* Guide */}
      <div
        className="pointer-events-none fixed inset-x-0 top-[4.75rem] z-20 flex justify-center px-4 lg:right-[calc(380px+3rem)]"
        role="status"
      >
        {step === "done" ? (
          <div className="pointer-events-auto flex max-w-md animate-[duo-fade-up_.5s_ease-out_both] flex-col gap-3 rounded-3xl border border-white/10 bg-ink-2/95 p-5 shadow-2xl backdrop-blur">
            <p className="font-display text-2xl font-extrabold">That&apos;s DUO.</p>
            <p className="text-cream/70">
              The real thing is the same, with your person on the other side: encrypted calls, a chat that keeps everything, and a
              room only you two can open.
            </p>
            <Link
              href="/sign-up?next=/home"
              className="flex w-fit items-center gap-2 rounded-full bg-duo-gradient px-5 py-2.5 font-semibold text-ink-0"
            >
              Make your room <ArrowRight className="size-4" />
            </Link>
          </div>
        ) : (
          <div className="flex items-center gap-3 rounded-full border border-white/10 bg-ink-2/90 py-2 pr-4 pl-2 shadow-xl backdrop-blur">
            <span className="grid size-7 place-items-center rounded-full bg-duo-gradient font-mono text-xs font-bold text-ink-0">
              {index + 1}/4
            </span>
            <span className="text-sm font-semibold">{STEPS[index]?.label}</span>
            <span className="flex gap-1" aria-hidden>
              {STEPS.map((s, i) => (
                <span
                  key={s.id}
                  className={cn("size-1.5 rounded-full", i < index ? "bg-mint" : i === index ? "bg-coral" : "bg-white/20")}
                />
              ))}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

function Ctl({
  label,
  on,
  pulse,
  onClick,
  children,
}: {
  label: string;
  on?: boolean;
  pulse?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-pressed={on}
      title={label}
      className={cn(
        "grid size-12 place-items-center rounded-2xl backdrop-blur transition-transform active:scale-95 [&_svg]:size-5",
        on ? "bg-coral text-ink-0" : "bg-black/45 text-cream hover:bg-black/60",
        pulse && "animate-[duo-pulse-ring_1.4s_ease-out_infinite]",
      )}
    >
      {children}
    </button>
  );
}

/** You draw in coral; after your first stroke, Sam draws a heart in violet. */
function SharedCanvas({ onStroke, samDraws, onClose }: { onStroke: () => void; samDraws: boolean; onClose: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const last = useRef<{ x: number; y: number } | null>(null);
  const samDone = useRef(false);

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const r = c.getBoundingClientRect();
    c.width = r.width * 2;
    c.height = r.height * 2;
    const ctx = c.getContext("2d")!;
    ctx.scale(2, 2);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
  }, []);

  const seg = (a: { x: number; y: number }, b: { x: number; y: number }, color: string) => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    ctx.strokeStyle = color;
    ctx.lineWidth = 7;
    ctx.shadowColor = color;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  };

  const samHeart = () => {
    const c = ref.current;
    if (!c || samDone.current || !samDraws) return;
    samDone.current = true;
    const w = c.width / 2;
    const h = c.height / 2;
    const cx = w * 0.72;
    const cy = h * 0.4;
    const s = Math.min(w, h) / 70;
    const pts = Array.from({ length: 90 }, (_, i) => {
      const t = (i / 89) * Math.PI * 2;
      return {
        x: cx + 16 * Math.sin(t) ** 3 * s,
        y: cy - (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * s,
      };
    });
    pts.forEach((p, i) => i > 0 && setTimeout(() => seg(pts[i - 1]!, p, "#a593ff"), 600 + i * 14));
  };

  const pt = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  return (
    <div className="absolute inset-0 z-10">
      <canvas
        ref={ref}
        className="size-full cursor-crosshair touch-none"
        aria-label="Draw here. Sam sees it too."
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          last.current = pt(e);
        }}
        onPointerMove={(e) => {
          if (!last.current) return;
          const b = pt(e);
          seg(last.current, b, "#ff8a6e");
          last.current = b;
        }}
        onPointerUp={() => {
          last.current = null;
          samHeart();
          onStroke();
        }}
      />
      <div className="absolute top-4 left-4 flex items-center gap-2 rounded-full border border-white/10 bg-ink-2/90 py-1 pr-1 pl-3 text-xs font-semibold backdrop-blur">
        <span className="size-2 rounded-full bg-coral" /> You <span className="size-2 rounded-full bg-violet" /> Sam
        <button
          type="button"
          onClick={onClose}
          aria-label="Done drawing"
          className="ml-1 flex items-center gap-1 rounded-full bg-coral px-2 py-1 text-ink-0"
        >
          <Check className="size-3" /> Done
        </button>
      </div>
    </div>
  );
}

/** A made-up film (just moving colour) with one progress bar for both. */
function FakeFilm() {
  const [t, setT] = useState(0.05);
  useEffect(() => {
    const i = setInterval(() => setT((x) => (x >= 1 ? 0 : x + 0.002)), 50);
    return () => clearInterval(i);
  }, []);
  return (
    <div className="absolute inset-0 bg-[linear-gradient(160deg,oklch(0.45_0.1_250),oklch(0.22_0.06_300))]">
      <div
        className="absolute inset-0 bg-[radial-gradient(25%_35%_at_70%_35%,oklch(0.88_0.12_85/80%),transparent),radial-gradient(70%_35%_at_30%_100%,oklch(0.42_0.1_150/85%),transparent)]"
        style={{ transform: `translateX(${-t * 40}%) scale(1.8)` }}
        aria-hidden
      />
      <div className="absolute inset-x-4 bottom-24 flex items-center justify-between gap-3 rounded-2xl bg-black/40 px-4 py-2 text-sm backdrop-blur">
        <span className="font-semibold">Watching together</span>
        <span className="font-mono text-xs text-cream/70">You + Sam · in sync</span>
      </div>
      <div className="absolute inset-x-4 bottom-[5.25rem] h-1 overflow-hidden rounded-full bg-white/25">
        <div className="h-full bg-cream" style={{ width: `${t * 100}%` }} />
      </div>
    </div>
  );
}

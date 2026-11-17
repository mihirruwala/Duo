"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * A day for two, 10½ hours apart. Scrolling scrubs a day of Mumbai time; Toronto's clock and both skies follow.
 * The moments are what DUO is for: things to wake up to, and the few hours you're both awake.
 */

const OFFSET_H = -10.5; // Toronto (EST) relative to Mumbai (IST)
const START_H = 6; // the day starts at 6:00 in Mumbai

type Moment = { at: number; title: string; body: string; you: string; them: string };
const MOMENTS: Moment[] = [
  {
    at: 7,
    title: "Good morning, good night",
    body: "You wake up as they wind down. A voice note crosses the gap.",
    you: "🎙️",
    them: "🌙",
  },
  {
    at: 13,
    title: "Something to wake up to",
    body: "They're asleep. You leave a video note from your lunch break.",
    you: "📹",
    them: "💤",
  },
  { at: 18.5, title: "Their morning", body: "A 💗 lands on your note before they've had coffee.", you: "💗", them: "☕" },
  {
    at: 22.5,
    title: "The overlap",
    body: "Their lunch, your evening. A call, a sticker, a film added to the list.",
    you: "📞",
    them: "🥪",
  },
  {
    at: 23.5,
    title: "Same second, two cities",
    body: "Watch together: press play once, it plays for both.",
    you: "🍿",
    them: "🍿",
  },
  {
    at: 25.5,
    title: "Fall asleep together",
    body: "Hang-out mode: a quiet open line. Your screen sleeps; you're still there.",
    you: "😴",
    them: "💻",
  },
];

function fmt(h: number) {
  const x = ((h % 24) + 24) % 24;
  const hh = Math.floor(x);
  const mm = Math.round((x - hh) * 60) % 60;
  const ampm = hh < 12 ? "am" : "pm";
  return { time: `${hh % 12 === 0 ? 12 : hh % 12}:${String(mm).padStart(2, "0")}`, ampm };
}

/** Sky colour for a local hour: night, dawn, day, dusk. */
function sky(h: number) {
  const x = ((h % 24) + 24) % 24;
  if (x < 5 || x >= 21) return "oklch(0.2 0.05 270)";
  if (x < 8) return "oklch(0.55 0.13 35)";
  if (x < 17) return "oklch(0.62 0.09 235)";
  return "oklch(0.45 0.13 305)";
}

export function DayForTwo() {
  const section = useRef<HTMLElement>(null);
  const [hour, setHour] = useState(START_H + 1);

  useEffect(() => {
    const el = section.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.dataset.still = "";
      return;
    }
    let raf = 0;
    const update = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, -r.top / (r.height - window.innerHeight)));
      setHour(START_H + 1 + p * 19.5);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  const current = [...MOMENTS].reverse().find((m) => hour >= m.at - 0.4) ?? MOMENTS[0]!;
  const mumbai = fmt(hour);
  const toronto = fmt(hour + OFFSET_H);
  const bothAwake = (h: number) => {
    const a = ((h % 24) + 24) % 24;
    const b = (((h + OFFSET_H) % 24) + 24) % 24;
    return a >= 7 && a < 24 && b >= 7 && b < 24;
  };

  return (
    <section ref={section} className="group relative h-[400vh] data-[still]:h-auto" aria-labelledby="day-title">
      <div className="sticky top-0 flex h-dvh flex-col justify-center gap-10 overflow-hidden px-4 py-16 group-data-[still]:static group-data-[still]:h-auto sm:px-8">
        <div className="mx-auto w-full max-w-6xl">
          <p className="font-mono text-xs tracking-[0.3em] text-cream/50 uppercase">A day for two</p>
          <h2
            id="day-title"
            className="mt-3 max-w-3xl font-display text-[clamp(2.25rem,5.5vw,4.75rem)] leading-[0.95] font-extrabold tracking-[-0.03em]"
          >
            Ten and a half hours apart. <span className="text-cream/45">Never out of reach.</span>
          </h2>
        </div>

        <div className="mx-auto grid w-full max-w-6xl gap-4 group-data-[still]:hidden md:grid-cols-2" aria-hidden>
          {(
            [
              ["You", "Mumbai", mumbai, hour, "text-coral"],
              ["Them", "Toronto", toronto, hour + OFFSET_H, "text-violet"],
            ] as const
          ).map(([who, city, t, h, tint]) => (
            <div
              key={who}
              className="relative overflow-hidden rounded-[2rem] border border-white/10 p-6 transition-[background-color] duration-700 sm:p-8"
              style={{ backgroundColor: sky(h) }}
            >
              <div className="absolute inset-0 bg-gradient-to-b from-transparent to-black/50" />
              <div className="relative flex items-end justify-between gap-4">
                <div>
                  <p className={cn("font-display text-xl font-bold", tint)}>{who}</p>
                  <p className="font-mono text-xs tracking-widest text-cream/70 uppercase">{city}</p>
                </div>
                <span className="text-4xl">{who === "You" ? current.you : current.them}</span>
              </div>
              <p className="relative mt-6 font-mono text-[clamp(3rem,8vw,6.5rem)] leading-none font-medium tracking-tight text-cream tabular-nums">
                {t.time}
                <span className="ml-2 text-[0.35em] text-cream/60">{t.ampm}</span>
              </p>
            </div>
          ))}
        </div>

        <div className="mx-auto w-full max-w-6xl group-data-[still]:hidden" aria-hidden>
          <div className="relative h-1.5 overflow-hidden rounded-full bg-white/10">
            <div
              className="absolute inset-y-0 left-0 bg-duo-gradient"
              style={{ width: `${((hour - START_H - 1) / 19.5) * 100}%` }}
            />
          </div>
          <div className="mt-6 min-h-24" key={current.title}>
            <p className="animate-[duo-fade-up_.5s_ease-out_both] font-display text-2xl font-bold sm:text-3xl">
              {current.title}
              {bothAwake(hour) && (
                <span className="ml-3 inline-block translate-y-[-0.2em] rounded-full bg-mint/15 px-2.5 py-0.5 align-middle font-mono text-[11px] tracking-widest text-mint uppercase">
                  both awake
                </span>
              )}
            </p>
            <p className="mt-1 max-w-xl animate-[duo-fade-up_.5s_.08s_ease-out_both] text-lg text-cream/70">{current.body}</p>
          </div>
        </div>

        {/* Reduced motion / no scrubbing: the same story as a plain list. */}
        <ol className="mx-auto hidden w-full max-w-6xl gap-3 group-data-[still]:grid sm:grid-cols-2 lg:grid-cols-3">
          {MOMENTS.map((m) => (
            <li key={m.title} className="surface rounded-3xl p-5">
              <p className="font-mono text-xs text-cream/60">
                {fmt(m.at).time} {fmt(m.at).ampm} Mumbai · {fmt(m.at + OFFSET_H).time} {fmt(m.at + OFFSET_H).ampm} Toronto
              </p>
              <p className="mt-2 font-bold">{m.title}</p>
              <p className="text-sm text-muted-foreground">{m.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { JoinCodeForm } from "@/features/rooms/components/join-code-form";
import { useReducedMotion } from "../motion";
import { useNow } from "../time/use-now";
import { clockFace, DISTANCE_KM, MUMBAI, TORONTO } from "../time/zones";
import { CHAPTERS, type ChapterId } from "./chapters";
import { FilmCard, NotesCard } from "./demos";
import { HoursCard } from "./hours";
import type { StoryScene } from "./scene";

const KM = DISTANCE_KM.toLocaleString("en-US");
const FEATURES = [
  ["Hand over the mouse", "They ask, you allow it, one tap takes it back. Needs Chrome and the DUO Control extension."],
  ["Hang-out mode", "A quiet open line for when you're both just around."],
  ["Reactions", "Hearts and emoji land on their screen as you send them."],
  ["Backgrounds and filters", "Worked out on your own device."],
  ["Picture-in-picture", "Their face stays on top while you do something else."],
  ["Room wallpaper", "A look and a colour for every room."],
] as const;

/**
 * The landing page as one story. A single 3D scene stays on screen while the chapters scroll over it; how far
 * the page has scrolled between two chapters is the only thing the scene needs to know.
 */
export function Story({ startHref }: { startHref: string }) {
  const still = useReducedMotion();
  const canvas = useRef<HTMLCanvasElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const km = useRef<HTMLSpanElement>(null);
  const scene = useRef<StoryScene | null>(null);
  const pendingHours = useRef<[number, number] | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const [drew, setDrew] = useState(false);

  useEffect(() => {
    let gone = false;
    let made: StoryScene | null = null;
    let raf = 0;
    const update = () => {
      raf = 0;
      const el = root.current;
      if (!el) return;
      const middle = window.innerHeight / 2;
      const centres = [...el.querySelectorAll<HTMLElement>("[data-chapter]")].map((s) => {
        const r = s.getBoundingClientRect();
        return r.top + r.height / 2;
      });
      let p = 0;
      for (let i = 0; i < centres.length - 1; i++) {
        const [a, b] = [centres[i]!, centres[i + 1]!];
        if (middle >= a) p = i + Math.min(1, (middle - a) / (b - a));
      }
      made?.setProgress(p);
      // Words that sit straight on the scene stay put and fade, so they never slide across the rooms.
      el.querySelectorAll<HTMLElement>("[data-fade]").forEach((words) => {
        const away = Math.abs(p - Number(words.dataset.fade));
        const seen = 1 - Math.min(1, Math.max(0, (away - 0.12) / 0.12));
        words.style.opacity = String(seen);
        words.style.visibility = seen === 0 ? "hidden" : "";
      });
      if (km.current)
        km.current.textContent = Math.round(DISTANCE_KM * Math.min(1, Math.max(0, (p - 0.35) / 0.6))).toLocaleString("en-US");
    };
    const request = () => (raf ||= requestAnimationFrame(update));
    update();
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request);
    void (async () => {
      try {
        const [{ createStory }] = await Promise.all([import("./scene"), document.fonts.ready]);
        if (gone || !canvas.current) return;
        made = createStory(canvas.current, {
          still,
          onBackdrop: (css, light) => {
            const page = document.documentElement.style;
            page.setProperty("--story-bg", css);
            page.setProperty("--story-ink", light ? "var(--color-inkwell)" : "var(--color-paper)");
          },
        });
        scene.current = made;
        made.onDraw(() => setDrew(true));
        if (pendingHours.current) made.setHours(...pendingHours.current);
        update();
        setState("ready");
      } catch (e) {
        console.warn("The 3D scene couldn't start; showing a picture instead.", e);
        if (!gone) setState("failed");
      }
    })();
    return () => {
      gone = true;
      window.removeEventListener("scroll", request);
      window.removeEventListener("resize", request);
      cancelAnimationFrame(raf);
      made?.dispose();
      scene.current = null;
    };
  }, [still]);

  const setHours = useCallback((mumbai: number, toronto: number) => {
    pendingHours.current = [mumbai, toronto];
    scene.current?.setHours(mumbai, toronto);
  }, []);
  const setFilm = useCallback((t: number) => scene.current?.setFilm(t), []);

  return (
    <div ref={root} className="story relative" data-testid="story" data-scene={state}>
      <div className="sticky top-0 h-svh overflow-hidden">
        {state === "failed" && (
          // eslint-disable-next-line @next/next/no-img-element -- a plain fallback picture, only without WebGL
          <img src="/story/room.webp" alt="" className="absolute inset-0 size-full object-cover" />
        )}
        <canvas
          ref={canvas}
          aria-hidden
          className={cn("size-full touch-pan-y transition-opacity duration-700", state === "ready" ? "opacity-100" : "opacity-0")}
        />
      </div>

      <div className="pointer-events-none relative -mt-[100svh]">
        <Chapter id="cans" at="top" first>
          <div className="story-open">
            <h1 className="story-title">It used to take two cans and a string</h1>
            <p className="mt-4 max-w-[42ch] text-lg leading-snug text-balance">
              DUO is a private room for two people who live far apart. Video calls, chat, and everything you&apos;d do on the same
              sofa.
            </p>
            <div className="pointer-events-auto story-open-row mt-5 flex flex-wrap gap-3">
              <Link href={startHref} className="duo-btn">
                Make your room
              </Link>
              <button type="button" className="duo-btn duo-btn-quiet" onClick={() => (scene.current?.pluck(), hum())}>
                Pluck the string
              </button>
            </div>
          </div>
        </Chapter>

        <Chapter id="away" at="top" slim>
          <h2 className="story-title">Then one of you moved away</h2>
          <p className="mt-5 text-lg sm:text-xl">
            <span className="sr-only">Mumbai to Toronto is {KM} km.</span>
            <span aria-hidden>
              <span ref={km} className="font-story text-5xl font-bold tabular-nums sm:text-6xl">
                {KM}
              </span>{" "}
              <span className="whitespace-nowrap">km of string</span>
            </span>
          </p>
        </Chapter>

        <Chapter id="there" at="top">
          <h2 className="story-title">Your bedtime is their lunch</h2>
          <RightNow />
        </Chapter>

        <Chapter id="together" at="top">
          <h2 className="story-title">So we made one room out of two</h2>
          <p className="mt-4 max-w-[44ch] text-lg leading-snug sm:text-xl">
            It holds exactly two people. Your calls, messages, photos and lists are still there tomorrow.
          </p>
        </Chapter>

        <Chapter id="watch" at="right" card>
          <h2 className="story-h">Watch the same second of the same film</h2>
          <FilmCard onTime={setFilm} />
          <p className="mt-4 leading-relaxed">
            Paste a YouTube link. Either of you can pause or skip, and it happens on both sides.
          </p>
        </Chapter>

        <Chapter id="draw" at="left" card>
          <h2 className="story-h">Draw on the call</h2>
          <p className="mt-4 leading-relaxed">
            Try it: draw on the picture above the sofa. On a real call, your line shows up on their screen as you make it.
          </p>
          <button
            type="button"
            disabled={!drew}
            onClick={() => {
              scene.current?.clearDrawing();
              setDrew(false);
            }}
            className="duo-btn duo-btn-quiet duo-btn-small mt-5"
          >
            Clear my drawing
          </button>
        </Chapter>

        <Chapter id="notes" at="right" card>
          <h2 className="story-h">Leave something for the morning</h2>
          <NotesCard />
        </Chapter>

        <Chapter id="hours" at="left" card wide>
          <h2 className="story-h">Find the hours you&apos;re both awake</h2>
          <HoursCard onHours={setHours} />
        </Chapter>

        <Chapter id="more" at="right" card wide>
          <h2 className="story-h">The rest of the evening</h2>
          <dl className="mt-5 grid gap-x-6 gap-y-4 sm:grid-cols-2">
            {FEATURES.map(([name, line]) => (
              <div key={name}>
                <dt className="font-bold">{name}</dt>
                <dd className="mt-0.5 leading-snug">{line}</dd>
              </div>
            ))}
          </dl>
        </Chapter>

        <Chapter id="keys" at="left" card>
          <h2 className="story-h">Two keys, no spares</h2>
          <ul className="mt-4 flex flex-col gap-3 leading-relaxed">
            <li>An invite works once. When you&apos;re both in, the room refuses anyone else.</li>
            <li>Calls are end-to-end encrypted by default. The room&apos;s host can turn that off.</li>
            <li>
              Chat and photos can only be opened by the two of you, through DUO&apos;s access rules. They aren&apos;t end-to-end
              encrypted.
            </li>
            <li>No recordings, no ads.</li>
          </ul>
          <Link href="/privacy" className="mt-4 inline-flex min-h-11 items-center font-bold underline underline-offset-4">
            Read the privacy notes
          </Link>
        </Chapter>

        <Chapter id="start" at="top" last>
          <h2 className="story-title">Your half is ready</h2>
          <div className="mt-4 flex flex-wrap items-start justify-between gap-x-10 gap-y-5">
            <div>
              <p className="max-w-[40ch] text-lg leading-snug sm:text-xl">
                Make the room, send one link, and the other half is theirs.
              </p>
              <div className="pointer-events-auto mt-5 flex flex-wrap gap-3">
                <Link href={startHref} className="duo-btn">
                  Make your room
                </Link>
                <Link href="/try" className="duo-btn duo-btn-quiet">
                  Try a practice room
                </Link>
              </div>
            </div>
            <div id="join" className="pointer-events-auto w-full max-w-md scroll-mt-28">
              <p className="mb-2 text-lg sm:text-xl">Got an invite?</p>
              <JoinCodeForm className="[&_button]:h-12 [&_input]:w-full [&_input]:bg-black/25 [&_input]:sm:w-full" />
            </div>
          </div>
        </Chapter>
      </div>
    </div>
  );
}

function Chapter({
  id,
  at,
  card,
  wide,
  first,
  last,
  slim,
  children,
}: {
  id: ChapterId;
  at: "top" | "left" | "right";
  card?: boolean;
  wide?: boolean;
  first?: boolean;
  last?: boolean;
  /** Phones: keep the words clear of the string on the right. */
  slim?: boolean;
  children: React.ReactNode;
}) {
  const edge = first || last;
  const index = CHAPTERS.findIndex((c) => c.id === id);
  const bare = !card && !first;
  return (
    <section
      data-chapter={index}
      className={cn("relative flex flex-col", edge ? "min-h-svh" : cn("min-h-[190svh]", card && "justify-center"))}
    >
      {/* Links land where the chapter is in the middle of the screen. */}
      <span id={id} className={cn("absolute scroll-mt-0", !edge && "top-[calc(50%-50svh)]")} />
      <div
        className={cn(
          "mx-auto flex min-h-svh w-full max-w-[1500px] px-[var(--gutter)] pt-[5.5rem]",
          at === "top" && "items-start",
          bare && !last && "sticky top-0",
          at !== "top" && "max-md:pb-6 md:items-center",
          at !== "top" && (card ? "max-md:items-end" : "max-md:items-start"),
          at === "right" && "md:justify-end",
        )}
      >
        <div
          data-fade={bare && !last ? index : undefined}
          className={cn(
            card
              ? "pointer-events-auto w-full rounded-[1.75rem] bg-paper p-6 text-inkwell sm:p-8"
              : cn("w-full", slim && "max-md:max-w-[58%]"),
            card && (wide ? "md:max-w-[33rem]" : "md:max-w-[26rem]"),
          )}
        >
          {children}
        </div>
      </div>
    </section>
  );
}

function RightNow() {
  const now = useNow();
  const time = (tz: string) => (now === null ? "\u00a0" : `${clockFace(now, tz).time} ${clockFace(now, tz).period}`);
  return (
    <dl className="mt-6 flex gap-10">
      {[MUMBAI, TORONTO].map((c) => (
        <div key={c.id}>
          <dt className="text-lg">{c.name} right now</dt>
          <dd className="font-story text-4xl font-bold tabular-nums sm:text-5xl">{time(c.tz)}</dd>
        </div>
      ))}
    </dl>
  );
}

/** One plucked string, made on the spot (Karplus-Strong), only ever after a click. */
let audio: AudioContext | null = null;
function hum() {
  audio ??= new AudioContext();
  const rate = audio.sampleRate;
  const period = Math.round(rate / 196);
  const buffer = audio.createBuffer(1, rate * 1.6, rate);
  const d = buffer.getChannelData(0);
  for (let i = 0; i < d.length; i++)
    d[i] = i < period ? Math.random() * 2 - 1 : 0.4975 * (d[i - period]! + d[Math.max(0, i - period - 1)]!);
  const source = audio.createBufferSource();
  const gain = audio.createGain();
  gain.gain.value = 0.22;
  source.buffer = buffer;
  source.connect(gain).connect(audio.destination);
  source.start();
}

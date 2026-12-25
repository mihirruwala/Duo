"use client";

import { useEffect, useRef, useState } from "react";
import { Heart, Pause, Play } from "lucide-react";
import { cn } from "@/lib/utils";

const LENGTH = 90;
const stamp = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/** Their screen, in the card; yours is the television in the room. One clock drives both. */
export function FilmCard({ onTime }: { onTime: (seconds: number) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [playing, setPlaying] = useState(false);
  const [t, setT] = useState(12);
  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      setT((x) => (x + dt) % LENGTH);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing]);
  useEffect(() => {
    onTime(t);
    let live = true;
    void import("./surfaces").then(({ drawFilm }) => {
      const ctx = canvas.current?.getContext("2d");
      if (live && ctx) drawFilm(ctx, t);
    });
    return () => {
      live = false;
    };
  }, [t, onTime]);
  return (
    <div className="mt-5">
      <div className="relative overflow-hidden rounded-2xl bg-inkwell">
        <canvas
          ref={canvas}
          width={640}
          height={400}
          className="block aspect-[16/10] w-full"
          role="img"
          aria-label="Their screen, showing the same film as the television"
        />
        <span className="absolute top-3 left-3 rounded-full bg-inkwell px-3 py-1 text-sm text-paper">Their screen</span>
      </div>
      <div className="mt-3 flex items-center gap-3">
        <button
          type="button"
          onClick={() => setPlaying((p) => !p)}
          aria-label={playing ? "Pause for both" : "Play for both"}
          className="grid size-12 shrink-0 place-items-center rounded-full bg-inkwell text-paper"
        >
          {playing ? (
            <Pause className="size-5 fill-current" aria-hidden />
          ) : (
            <Play className="ml-0.5 size-5 fill-current" aria-hidden />
          )}
        </button>
        <input
          type="range"
          min={0}
          max={LENGTH - 0.1}
          step={0.1}
          value={t}
          onChange={(e) => setT(Number(e.target.value))}
          aria-label="Position in the film"
          aria-valuetext={stamp(t)}
          className="h-11 min-w-0 flex-1 cursor-pointer accent-brick"
        />
        <span className="w-10 text-right tabular-nums">{stamp(t)}</span>
      </div>
    </div>
  );
}

/** The loudness of the real recording, in 20 steps. */
const WAVE = [8, 13, 19, 21, 26, 19, 24, 19, 14, 18, 13, 9, 7, 8, 18, 14, 7, 6, 7, 8];
const NOTE_SECONDS = 2.9;

/** A night's worth of messages. Play the note, love the reply; nothing is sent. */
export function NotesCard() {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [t, setT] = useState(0);
  const [loved, setLoved] = useState(false);
  useEffect(() => {
    if (!playing) return;
    let raf = requestAnimationFrame(function tick() {
      setT(audio.current?.currentTime ?? 0);
      raf = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(raf);
  }, [playing]);
  return (
    <>
      <p className="mt-4 leading-relaxed">
        Voice and video notes, photos and shared lists wait in the room until the other one wakes up.
      </p>
      <div className="mt-5 flex flex-col gap-2">
        <div className="flex w-fit items-center gap-3 self-end rounded-[1.25rem] rounded-br-md bg-mumbai py-2 pr-4 pl-2">
          <audio
            ref={audio}
            src="/story/voice-note.m4a"
            preload="none"
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            onEnded={() => setT(0)}
          />
          <button
            type="button"
            onClick={() => {
              if (playing) audio.current?.pause();
              else void audio.current?.play().catch(() => setPlaying(false));
            }}
            aria-label={playing ? "Pause the voice note" : "Play the voice note"}
            className="grid size-11 shrink-0 place-items-center rounded-full bg-inkwell text-paper"
          >
            {playing ? (
              <Pause className="size-4 fill-current" aria-hidden />
            ) : (
              <Play className="ml-0.5 size-4 fill-current" aria-hidden />
            )}
          </button>
          <span className="flex h-7 items-center gap-[3px]" aria-hidden>
            {WAVE.map((h, i) => (
              <span
                key={i}
                className={cn("w-[3px] rounded-full bg-inkwell", i / WAVE.length >= t / NOTE_SECONDS && "opacity-35")}
                style={{ height: h }}
              />
            ))}
          </span>
          <span className="text-sm tabular-nums">{stamp(t > 0 ? t : Math.round(NOTE_SECONDS))}</span>
        </div>
        <div className="flex items-center gap-2">
          <p className="rounded-[1.25rem] rounded-bl-md bg-toronto px-4 py-2.5 leading-snug">hahahaha told you i was right</p>
          <button
            type="button"
            aria-pressed={loved}
            aria-label="Love this message"
            onClick={() => setLoved((v) => !v)}
            className="grid size-11 shrink-0 place-items-center rounded-full bg-paper-2 hover:bg-paper-3"
          >
            <Heart
              key={String(loved)}
              className={cn("size-5", loved && "animate-[duo-chip-pop_.35s_ease-out] fill-brick text-brick")}
              aria-hidden
            />
          </button>
        </div>
      </div>
    </>
  );
}

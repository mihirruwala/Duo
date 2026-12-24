"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { CalendarDays } from "lucide-react";
import { cn } from "@/lib/utils";
import { useNow } from "../time/use-now";
import {
  clockFace,
  differenceMinutes,
  formatDuration,
  localHour,
  minuteLabel,
  MUMBAI,
  sharedWindows,
  shortDate,
  TORONTO,
  zonedParts,
  zonedToInstant,
  type City,
} from "../time/zones";
import { Calendar, type Day } from "./calendar";

const STEP = 15;
const WAKE = 7;
type State = { lead: City["id"]; day: Day; minutes: number };
const cityOf = (id: City["id"]) => (id === "mumbai" ? MUMBAI : TORONTO);

function stateAt(at: number, lead: City["id"]): State {
  const p = zonedParts(at, cityOf(lead).tz);
  return {
    lead,
    day: { year: p.year, month: p.month, day: p.day },
    minutes: Math.min(1440 - STEP, Math.round((p.hour * 60 + p.minute) / STEP) * STEP),
  };
}
const instantOf = (s: State) =>
  zonedToInstant({ ...s.day, hour: Math.floor(s.minutes / 60), minute: s.minutes % 60 }, cityOf(s.lead).tz);

/** Pick a moment and the light in both halves of the room follows. Every number goes through IANA time zones. */
export function HoursCard({ onHours }: { onHours: (mumbai: number, toronto: number) => void }) {
  const now = useNow();
  const id = useId();
  const [state, setState] = useState<State | null>(null);
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const close = () => {
    setOpen(false);
    toggle.current?.focus();
  };

  useEffect(() => {
    if (now === null || state) return;
    const t = setTimeout(() => setState(stateAt(now, "mumbai")), 0);
    return () => clearTimeout(t);
  }, [now, state]);

  const view = useMemo(() => {
    if (!state) return null;
    const at = instantOf(state);
    const lead = cityOf(state.lead);
    const other = state.lead === "mumbai" ? TORONTO : MUMBAI;
    const p = zonedParts(at, lead.tz);
    return {
      at,
      lead,
      skipped: p.hour * 60 + p.minute !== state.minutes,
      ahead: differenceMinutes(at, MUMBAI.tz, TORONTO.tz),
      windows: sharedWindows(differenceMinutes(at, lead.tz, other.tz), WAKE * 60, 1440),
      asleep: [MUMBAI, TORONTO].filter((c) => localHour(at, c.tz) < WAKE),
    };
  }, [state]);

  useEffect(() => {
    if (view) onHours(localHour(view.at, MUMBAI.tz), localHour(view.at, TORONTO.tz));
  }, [view, onHours]);

  if (!state || !view) return <div className="h-[23rem]" />;
  const total = view.windows.reduce((s, [a, b]) => s + b - a, 0);
  return (
    <div className="mt-4">
      <fieldset className="grid grid-cols-2 gap-2">
        <legend className="sr-only">Set the time in</legend>
        {[MUMBAI, TORONTO].map((c) => {
          const f = clockFace(view.at, c.tz);
          const on = state.lead === c.id;
          return (
            <label
              key={c.id}
              className={cn(
                "cursor-pointer rounded-2xl px-4 py-3 transition-colors has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2",
                on ? (c.id === "mumbai" ? "bg-mumbai" : "bg-toronto") : "bg-paper-2 hover:bg-paper-3",
              )}
            >
              <input
                type="radio"
                name={`${id}-lead`}
                className="sr-only"
                checked={on}
                onChange={() => setState(stateAt(view.at, c.id))}
              />
              <span className="font-bold">{c.name}</span>
              <span className="mt-1 block font-story text-3xl leading-none font-bold tabular-nums sm:text-4xl">
                {f.time} {f.period}
              </span>
              <span className="mt-1.5 block text-sm">{shortDate(view.at, c.tz)}</span>
            </label>
          );
        })}
      </fieldset>

      <div className="relative mt-5 h-14">
        <div className="absolute inset-x-0 top-1/2 h-8 -translate-y-1/2 overflow-hidden rounded-full bg-inkwell" aria-hidden>
          {view.windows.map(([a, b]) => (
            <span
              key={a}
              className="absolute inset-y-0 bg-butter"
              style={{ left: `${a / 14.4}%`, width: `${(b - a) / 14.4}%` }}
            />
          ))}
        </div>
        <input
          type="range"
          min={0}
          max={1440 - STEP}
          step={STEP}
          value={state.minutes}
          onChange={(e) => setState({ ...state, minutes: Number(e.target.value) })}
          aria-label={`Time in ${view.lead.name}`}
          aria-valuetext={`${minuteLabel(state.minutes)} in ${view.lead.name}`}
          className="day-range absolute inset-0 size-full"
        />
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          ref={toggle}
          aria-expanded={open}
          aria-controls={`${id}-calendar`}
          onClick={() => setOpen((o) => !o)}
          className="inline-flex h-11 items-center gap-2 rounded-full bg-inkwell px-5 font-bold text-paper"
        >
          <CalendarDays className="size-4" aria-hidden />
          {shortDate(Date.UTC(state.day.year, state.day.month - 1, state.day.day, 12), "UTC")}
        </button>
        <button
          type="button"
          onClick={() => now !== null && setState(stateAt(now, state.lead))}
          className="h-11 px-3 font-bold underline underline-offset-4"
        >
          Back to now
        </button>
      </div>
      {open && (
        <div id={`${id}-calendar`}>
          <Calendar
            value={state.day}
            today={now === null ? null : stateAt(now, state.lead).day}
            onPick={(day) => {
              setState({ ...state, day });
              close();
            }}
            onClose={close}
          />
        </div>
      )}

      <div className={cn("mt-4 leading-relaxed", open && "hidden")} aria-live="polite">
        <p className="text-lg font-bold">
          {view.asleep.length === 0
            ? "You're both likely awake. Good time to call."
            : view.asleep.length === 2
              ? "You're both probably asleep."
              : `${view.asleep[0]!.name} is probably asleep. Leave a voice note.`}
        </p>
        <p>
          {view.skipped &&
            `The clocks go forward in ${view.lead.name}, so that time is skipped. This is the moment right after. `}
          Mumbai is {formatDuration(view.ahead)} ahead. The yellow hours suit you both: {formatDuration(total)} awake together,{" "}
          {view.windows.map(([a, b]) => `${minuteLabel(a)} to ${minuteLabel(b)}`).join(" and ")} in {view.lead.name}.
        </p>
      </div>
    </div>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { offsetMinutes, TORONTO } from "../time/zones";

export type Day = { year: number; month: number; day: number };
const utc = (d: Day) => Date.UTC(d.year, d.month - 1, d.day, 12);
const DAY = 86_400_000;
const fromUtc = (t: number): Day => {
  const d = new Date(t);
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() };
};
const same = (a: Day | null, b: Day) => !!a && utc(a) === utc(b);
const month = new Intl.DateTimeFormat("en-GB", { month: "long", timeZone: "UTC" });
const full = new Intl.DateTimeFormat("en-GB", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});
/** Toronto changes its clocks during this day (Mumbai never does). */
const clocksChange = (t: number) => offsetMinutes(t - DAY / 2, TORONTO.tz) !== offsetMinutes(t + DAY / 2, TORONTO.tz);

/** A tear-off wall calendar. Arrow keys move by day and week, Page Up and Down by month, Escape closes it. */
export function Calendar({
  value,
  today,
  onPick,
  onClose,
}: {
  value: Day;
  today: Day | null;
  onPick: (d: Day) => void;
  onClose: () => void;
}) {
  const [cursor, setCursor] = useState(value);
  const grid = useRef<HTMLDivElement>(null);
  const moved = useRef(true);

  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    grid.current?.querySelector<HTMLButtonElement>('[tabindex="0"]')?.focus({ preventScroll: true });
  }, [cursor]);

  const shiftMonth = (by: number) => {
    const last = new Date(Date.UTC(cursor.year, cursor.month + by, 0)).getUTCDate();
    setCursor(fromUtc(Date.UTC(cursor.year, cursor.month - 1 + by, Math.min(cursor.day, last), 12)));
  };
  const first = Date.UTC(cursor.year, cursor.month - 1, 1, 12);
  const lead = (new Date(first).getUTCDay() + 6) % 7; // weeks start on Monday
  const length = new Date(Date.UTC(cursor.year, cursor.month, 0)).getUTCDate();
  const change = Array.from({ length }, (_, i) => first + i * DAY).find(clocksChange);

  const onKeyDown = (e: React.KeyboardEvent) => {
    const by = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    if (e.key === "Escape") onClose();
    else if (by) setCursor(fromUtc(utc(cursor) + by * DAY));
    else if (e.key === "PageUp" || e.key === "PageDown") shiftMonth(e.key === "PageUp" ? -1 : 1);
    else return;
    moved.current = true;
    e.preventDefault();
  };

  return (
    <div className="mt-3 overflow-hidden rounded-2xl bg-white" role="group" aria-label="Choose a day">
      <div className="flex items-center justify-between bg-brick py-2 pr-2 pl-5 text-white">
        <p className="font-story text-3xl font-bold" aria-live="polite">
          {month.format(first)} <span className="text-xl font-semibold">{cursor.year}</span>
        </p>
        <span className="flex">
          <button
            type="button"
            onClick={() => shiftMonth(-1)}
            aria-label="Previous month"
            className="grid size-11 place-items-center rounded-full hover:bg-black/20"
          >
            <ChevronLeft aria-hidden />
          </button>
          <button
            type="button"
            onClick={() => shiftMonth(1)}
            aria-label="Next month"
            className="grid size-11 place-items-center rounded-full hover:bg-black/20"
          >
            <ChevronRight aria-hidden />
          </button>
        </span>
      </div>
      <div className="px-3 pt-3 pb-3" ref={grid} onKeyDown={onKeyDown}>
        <div className="grid grid-cols-7 text-center text-sm" aria-hidden>
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
            <span key={d} className="py-1">
              {d}
            </span>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {Array.from({ length }, (_, i) => {
            const t = first + i * DAY;
            const d = fromUtc(t);
            const picked = same(value, d);
            return (
              <button
                key={i}
                type="button"
                tabIndex={d.day === cursor.day ? 0 : -1}
                aria-pressed={picked}
                aria-current={same(today, d) ? "date" : undefined}
                aria-label={`${full.format(t)}${t === change ? ", clocks change in Toronto" : ""}`}
                onClick={() => onPick(d)}
                style={i === 0 ? { gridColumnStart: lead + 1 } : undefined}
                className={cn(
                  "mx-auto grid size-10 place-items-center rounded-full font-story text-lg font-semibold tabular-nums transition-colors sm:size-11",
                  picked ? "bg-inkwell text-white" : t === change ? "bg-toronto hover:bg-toronto/70" : "hover:bg-butter/50",
                  same(today, d) && !picked && "bg-butter",
                )}
              >
                {d.day}
              </button>
            );
          })}
        </div>
        {change && (
          <p className="mt-2 px-2 text-sm">
            The clocks change in Toronto on {new Date(change).getUTCDate()} {month.format(change)}.
          </p>
        )}
      </div>
    </div>
  );
}

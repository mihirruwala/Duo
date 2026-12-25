/**
 * Real time-zone maths for the landing page. Everything goes through IANA zone names and Intl, so daylight
 * saving and date changes come from the platform's tz database, never from a fixed offset.
 */

export type City = {
  id: "mumbai" | "toronto";
  name: string;
  country: string;
  tz: string;
  lat: number;
  lon: number;
};

export const MUMBAI: City = { id: "mumbai", name: "Mumbai", country: "India", tz: "Asia/Kolkata", lat: 19.076, lon: 72.8777 };
export const TORONTO: City = {
  id: "toronto",
  name: "Toronto",
  country: "Canada",
  tz: "America/Toronto",
  lat: 43.6532,
  lon: -79.3832,
};

export type ZonedParts = {
  year: number;
  month: number; // 1-12
  day: number;
  hour: number; // 0-23
  minute: number;
  second: number;
  weekday: number; // 0 = Sunday
};

const partsFormatters = new Map<string, Intl.DateTimeFormat>();
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function partsFormatter(tz: string) {
  let f = partsFormatters.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
      weekday: "short",
    });
    partsFormatters.set(tz, f);
  }
  return f;
}

/** The wall-clock reading in `tz` at instant `at`. */
export function zonedParts(at: Date | number, tz: string): ZonedParts {
  const out: Record<string, string> = {};
  for (const p of partsFormatter(tz).formatToParts(at)) out[p.type] = p.value;
  return {
    year: Number(out.year),
    month: Number(out.month),
    day: Number(out.day),
    hour: Number(out.hour) % 24,
    minute: Number(out.minute),
    second: Number(out.second),
    weekday: WEEKDAYS.indexOf(out.weekday ?? "Sun"),
  };
}

/** Minutes `tz` is ahead of UTC at instant `at` (IST → 330, EST → -300, EDT → -240). */
export function offsetMinutes(at: Date | number, tz: string): number {
  const t = typeof at === "number" ? at : at.getTime();
  const p = zonedParts(t, tz);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return Math.round((asUtc - Math.floor(t / 1000) * 1000) / 60_000);
}

/** How far `a` is ahead of `b`, in minutes, at instant `at`. Mumbai vs Toronto: 570 or 630. */
export function differenceMinutes(at: Date | number, a: string, b: string): number {
  return offsetMinutes(at, a) - offsetMinutes(at, b);
}

export type WallTime = { year: number; month: number; day: number; hour: number; minute: number };

/**
 * The instant at which `tz`'s clocks read `wall`. For a time skipped by a spring-forward gap, returns the
 * instant the clocks jump past it (so 2:30 on a gap day comes back as 3:30); for an ambiguous fall-back time,
 * the first of the two.
 */
export function zonedToInstant(wall: WallTime, tz: string): number {
  const guess = Date.UTC(wall.year, wall.month - 1, wall.day, wall.hour, wall.minute);
  // The offsets in force half a day either side cover any single transition.
  const before = offsetMinutes(guess - 12 * 3600_000, tz);
  const after = offsetMinutes(guess + 12 * 3600_000, tz);
  const valid = [before, after]
    .map((o) => guess - o * 60_000)
    .filter((t) => {
      const p = zonedParts(t, tz);
      return p.day === wall.day && p.hour === wall.hour && p.minute === wall.minute;
    });
  if (valid.length) return Math.min(...valid);
  return guess - before * 60_000; // in a gap: read with the old offset, which lands just past the jump
}

/** "9 h 30 m", "10 h 30 m", "11 h". */
export function formatDuration(minutes: number): string {
  const m = Math.abs(minutes);
  const h = Math.floor(m / 60);
  const r = m % 60;
  if (!h) return `${r} min`;
  return r ? `${h} h ${r} m` : `${h} h`;
}

const timeFormatters = new Map<string, Intl.DateTimeFormat>();
const dateFormatters = new Map<string, Intl.DateTimeFormat>();

/** { time: "7:02", period: "am" } in `tz`. */
export function clockFace(at: Date | number, tz: string) {
  let f = timeFormatters.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", { timeZone: tz, hour: "numeric", minute: "2-digit", hour12: true });
    timeFormatters.set(tz, f);
  }
  const parts = f.formatToParts(at);
  const hour = parts.find((p) => p.type === "hour")?.value ?? "";
  const minute = parts.find((p) => p.type === "minute")?.value ?? "";
  const period = (parts.find((p) => p.type === "dayPeriod")?.value ?? "").toLowerCase();
  return { hour, minute, time: `${hour}:${minute}`, period };
}

/** "Sat 28 Nov" in `tz`. */
export function shortDate(at: Date | number, tz: string): string {
  let f = dateFormatters.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat("en-GB", { timeZone: tz, weekday: "short", day: "numeric", month: "short" });
    dateFormatters.set(tz, f);
  }
  return f.format(at);
}

/** The short zone name in force at `at` ("GMT+5:30", "EST", "EDT"), for fine print. */
export function zoneAbbreviation(at: Date | number, tz: string): string {
  const name = new Intl.DateTimeFormat("en-US", { timeZone: tz, timeZoneName: "short" })
    .formatToParts(at)
    .find((p) => p.type === "timeZoneName")?.value;
  return name === "GMT+5:30" ? "IST" : (name ?? "");
}

export type Phase = "night" | "dawn" | "day" | "dusk";

/** A rough sky for a local hour (0-24, fractional). Used for colour, never for maths. */
export function phaseOf(hour: number): Phase {
  const h = ((hour % 24) + 24) % 24;
  if (h < 5 || h >= 21) return "night";
  if (h < 8) return "dawn";
  if (h < 18) return "day";
  return "dusk";
}

/** Local hour as a fraction (13.5 = 1:30 pm). */
export function localHour(at: Date | number, tz: string): number {
  const p = zonedParts(at, tz);
  return p.hour + p.minute / 60 + p.second / 3600;
}

export type Window = { start: number; end: number };

/**
 * The hours both people are awake, as instants, for the waking day in `a` that contains (or follows) `at`.
 * Waking hours are [wake, sleep) local time in each city; sleep may be 24 (midnight).
 */
export function awakeOverlap(at: Date | number, a: string, b: string, wake = 7, sleep = 24): Window | null {
  const t = typeof at === "number" ? at : at.getTime();
  const pa = zonedParts(t, a);
  const dayWindow = (tz: string, y: number, m: number, d: number): Window => {
    const start = zonedToInstant({ year: y, month: m, day: d, hour: wake, minute: 0 }, tz);
    const end =
      sleep >= 24
        ? zonedToInstant(nextDay({ year: y, month: m, day: d, hour: 0, minute: 0 }), tz)
        : zonedToInstant({ year: y, month: m, day: d, hour: sleep, minute: 0 }, tz);
    return { start, end };
  };
  const awakeA = dayWindow(a, pa.year, pa.month, pa.day);
  let best: Window | null = null;
  // b's calendar days that could touch a's waking day.
  for (const shift of [-1, 0, 1]) {
    const pb = zonedParts(awakeA.start + shift * 86_400_000, b);
    const w = dayWindow(b, pb.year, pb.month, pb.day);
    const start = Math.max(awakeA.start, w.start);
    const end = Math.min(awakeA.end, w.end);
    if (end > start && (!best || end - start > best.end - best.start)) best = { start, end };
  }
  return best;
}

/** Whole minutes from `at` until the clocks in `tz` next read `hour`:00 (0 = midnight). */
export function minutesUntil(at: number, tz: string, hour: number): number {
  const p = zonedParts(at, tz);
  const today = { year: p.year, month: p.month, day: p.day, hour, minute: 0 };
  const first = zonedToInstant(today, tz);
  return Math.round(((first > at ? first : zonedToInstant(nextDay(today), tz)) - at) / 60_000);
}

/** What this particular moment is like for the two of them. Awake = 7 am to midnight. */
export function momentNote(at: number, wake = 7): { title: string; detail: string } {
  const [m, t] = [localHour(at, MUMBAI.tz), localHour(at, TORONTO.tz)];
  const asleep = m < wake ? MUMBAI : t < wake ? TORONTO : null;
  if (asleep) {
    const other = asleep === MUMBAI ? TORONTO : MUMBAI;
    const left = minutesUntil(at, asleep.tz, wake);
    const up = clockFace(at + left * 60_000, other.tz);
    return {
      title:
        left <= 60
          ? `${asleep.name} wakes up soon.`
          : left > (wake - 1) * 60
            ? `${asleep.name} has only just gone to bed.`
            : `${asleep.name} is probably asleep.`,
      detail: `Leave a voice note. It gets heard in about ${formatDuration(left)}, when it's ${up.time} ${up.period} in ${other.name}.`,
    };
  }
  // Whoever reaches midnight first ends the call.
  const [first, left] = [MUMBAI, TORONTO]
    .map((c) => [c, minutesUntil(at, c.tz, 0)] as const)
    .reduce((a, b) => (b[1] < a[1] ? b : a));
  const other = first === MUMBAI ? TORONTO : MUMBAI;
  const hour = localHour(at, other.tz);
  const theirs = hour < 9 ? "is just up" : hour < 11.5 ? "is having coffee" : hour < 14 ? "is at lunch" : "has the afternoon";
  return {
    title: left <= 60 ? `Quick, ${first.name} is nearly in bed.` : `Call now. ${other.name} ${theirs}, ${first.name} is home.`,
    detail: `You have ${formatDuration(left)} before it's midnight in ${first.name}.`,
  };
}

function nextDay(w: WallTime): WallTime {
  const d = new Date(Date.UTC(w.year, w.month - 1, w.day + 1));
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate(), hour: w.hour, minute: w.minute };
}

/** Great-circle distance in km (haversine, mean Earth radius). */
export function greatCircleKm(a: { lat: number; lon: number }, b: { lat: number; lon: number }): number {
  const r = (x: number) => (x * Math.PI) / 180;
  const h = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lon - a.lon) / 2) ** 2;
  return 2 * 6371.0088 * Math.asin(Math.sqrt(h));
}

/** Mumbai ↔ Toronto, computed once: 12,488 km. */
export const DISTANCE_KM = Math.round(greatCircleKm(MUMBAI, TORONTO));

/**
 * The stretches of a day when both people are awake, given how far `a` is ahead of `b` (minutes). Returned
 * in `a`'s local minutes (0–1440), sorted. Awake = [wake, sleep) local in both cities. The day is treated as a
 * cycle, so a window that crosses `b`'s midnight is still found.
 */
export function sharedWindows(diffMinutes: number, wake = 7 * 60, sleep = 24 * 60): [number, number][] {
  const D = 1440;
  const a: [number, number] = [wake, sleep];
  // b's waking hours expressed on a's clock, split where they wrap past midnight.
  const s = (((wake + diffMinutes) % D) + D) % D;
  const e = s + (sleep - wake);
  const bParts: [number, number][] =
    e <= D
      ? [[s, e]]
      : [
          [s, D],
          [0, e - D],
        ];
  const out: [number, number][] = [];
  for (const [bs, be] of bParts) {
    const lo = Math.max(a[0], bs);
    const hi = Math.min(a[1], be);
    if (hi > lo) out.push([lo, hi]);
  }
  return out.sort((x, y) => x[0] - y[0]);
}

/** A local minute-of-day as "5:30 pm", with "midnight" and "noon" spelled out. */
export function minuteLabel(minute: number): string {
  const m = ((Math.round(minute) % 1440) + 1440) % 1440;
  if (m === 0) return "midnight";
  if (m === 720) return "noon";
  const h = Math.floor(m / 60);
  const mm = m % 60;
  return `${h % 12 === 0 ? 12 : h % 12}:${String(mm).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
}

/**
 * What happened in the call you just left: how long, how many photos, drawings and reactions.
 * Kept in memory for this tab only (nothing is stored or sent); shown on the "You left the call" screen.
 */
type Summary = { startedAt: number; photos: number; drawings: number; reactions: number };
let current: Summary = { startedAt: 0, photos: 0, drawings: 0, reactions: 0 };

export function beginCallSummary() {
  current = { startedAt: Date.now(), photos: 0, drawings: 0, reactions: 0 };
}

export function countInCall(kind: "photos" | "drawings" | "reactions") {
  if (current.startedAt) current[kind] += 1;
}

/** "52 minutes together · 3 photos · 1 drawing", or null for calls under half a minute. */
export function callSummaryLine(now = Date.now()): string | null {
  if (!current.startedAt) return null;
  const secs = Math.round((now - current.startedAt) / 1000);
  if (secs < 30) return null;
  const mins = Math.round(secs / 60);
  const time =
    mins < 1
      ? "Under a minute together"
      : mins < 60
        ? `${mins} minute${mins === 1 ? "" : "s"} together`
        : `${Math.floor(mins / 60)} h ${mins % 60} min together`;
  const bits = [time];
  const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;
  if (current.photos) bits.push(plural(current.photos, "photo"));
  if (current.drawings) bits.push(plural(current.drawings, "drawing"));
  if (current.reactions) bits.push(plural(current.reactions, "reaction"));
  return bits.join(" · ");
}

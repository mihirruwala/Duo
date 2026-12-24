/**
 * The colour of the sky at a local hour, seen through the windows of the landing page's rooms:
 * `mid` at the top of the window, `low` at the horizon.
 */
type RGB = readonly [number, number, number];
export type Sky = { mid: string; low: string };

const hex = (h: string): RGB => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as unknown as RGB;

const KEYS = (
  [
    [0, "#101b45", "#26356a"],
    [4.5, "#17234f", "#3a4579"],
    [6, "#85598a", "#ffb48c"],
    [7.5, "#4a75b0", "#ffdfb8"],
    [10, "#2c74bd", "#bfe0f2"],
    [15, "#2c74bd", "#bfe0f2"],
    [17, "#5673a8", "#ffd79c"],
    [18.5, "#a14f79", "#ff9c57"],
    [20, "#3b326e", "#8f5b86"],
    [22, "#121d49", "#2c3a70"],
    [24, "#101b45", "#26356a"],
  ] as const
).map(([h, mid, low]) => ({ h, mid: hex(mid), low: hex(low) }));

export function skyAt(hour: number): Sky {
  const h = ((hour % 24) + 24) % 24;
  const i = KEYS.findIndex((k) => k.h > h);
  const a = KEYS[i - 1]!;
  const b = KEYS[i]!;
  const t = (h - a.h) / (b.h - a.h);
  const blend = (x: RGB, y: RGB) => `rgb(${x.map((v, j) => Math.round(v + (y[j]! - v) * t)).join(",")})`;
  return { mid: blend(a.mid, b.mid), low: blend(a.low, b.low) };
}

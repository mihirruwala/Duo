import { z } from "zod";

/**
 * Draw together: a shared canvas over the call, sent over LiveKit data messages.
 * Points are normalised to 0..10000 of the drawing area, so each person's screen size doesn't matter.
 */
export const DRAW_TOPIC = "duo.draw";
export const DRAW_COLORS = ["#ff8a6e", "#ff6fae", "#a593ff", "#6ec8ff", "#7ee0a8", "#ffd166", "#ffffff", "#1a1420"] as const;
export const DRAW_SIZES = [4, 9, 18] as const;
const MAX_POINTS = 240; // flat x,y pairs per message
const strokeId = z.string().regex(/^[A-Za-z0-9-]{4,40}$/);

export const drawMessageSchema = z.discriminatedUnion("t", [
  z.object({ v: z.literal(1), t: z.literal("open") }),
  z.object({ v: z.literal(1), t: z.literal("close") }),
  z.object({ v: z.literal(1), t: z.literal("clear") }),
  z.object({ v: z.literal(1), t: z.literal("undo"), id: strokeId }),
  z.object({
    v: z.literal(1),
    t: z.literal("seg"),
    id: strokeId,
    c: z
      .number()
      .int()
      .min(0)
      .max(DRAW_COLORS.length - 1),
    s: z
      .number()
      .int()
      .min(0)
      .max(DRAW_SIZES.length - 1),
    p: z
      .array(z.number().int().min(0).max(10_000))
      .min(2)
      .max(MAX_POINTS)
      .refine((p) => p.length % 2 === 0, "points come in x,y pairs"),
  }),
]);
export type DrawMessage = z.infer<typeof drawMessageSchema>;
export type Stroke = { id: string; c: number; s: number; p: number[]; mine: boolean };

export function parseDraw(bytes: Uint8Array): DrawMessage | null {
  if (bytes.byteLength > 4096) return null;
  try {
    const r = drawMessageSchema.safeParse(JSON.parse(new TextDecoder().decode(bytes)));
    return r.success ? r.data : null;
  } catch {
    return null;
  }
}

export function encodeDraw(m: DrawMessage): Uint8Array<ArrayBuffer> {
  return new TextEncoder().encode(JSON.stringify(m));
}

/** Splits a run of points into messages small enough to send. */
export function chunkPoints(p: number[]): number[][] {
  const out: number[][] = [];
  for (let i = 0; i < p.length; i += MAX_POINTS) out.push(p.slice(i, i + MAX_POINTS));
  return out.filter((c) => c.length >= 2);
}

/** Applies one message to the stroke list (pure, for both people). */
export function applyDraw(strokes: Stroke[], m: DrawMessage, mine: boolean): Stroke[] {
  switch (m.t) {
    case "clear":
      return [];
    case "undo":
      return strokes.filter((s) => s.id !== m.id);
    case "seg": {
      const i = strokes.findIndex((s) => s.id === m.id);
      if (i === -1) return [...strokes.slice(-499), { id: m.id, c: m.c, s: m.s, p: m.p, mine }];
      const next = strokes.slice();
      next[i] = { ...next[i]!, p: [...next[i]!.p, ...m.p].slice(-20_000) };
      return next;
    }
    default:
      return strokes;
  }
}

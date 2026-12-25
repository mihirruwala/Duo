import { z } from "zod";

/**
 * Draw together: a shared canvas over the call, sent over LiveKit data messages.
 * Points are normalised to 0..10000 of the drawing area, so each person's screen size doesn't matter.
 */
export const DRAW_TOPIC = "duo.draw";
export const DRAW_COLORS = ["#ea5a3d", "#e98aa6", "#3c66a8", "#9dc0e6", "#6a9a5c", "#ffc659", "#ffffff", "#2e0d17"] as const;
export const DRAW_SIZES = [4, 9, 18] as const;
/** Eraser widths in CSS pixels, for the same three size buttons. */
export const ERASER_SIZES = [18, 36, 64] as const;
const MAX_POINTS = 240; // flat x,y pairs per message
const strokeId = z.string().regex(/^[A-Za-z0-9-]{4,40}$/);
const sizeIndex = z
  .number()
  .int()
  .min(0)
  .max(DRAW_SIZES.length - 1);
const points = z
  .array(z.number().int().min(0).max(10_000))
  .min(2)
  .max(MAX_POINTS)
  .refine((p) => p.length % 2 === 0, "points come in x,y pairs");
const boardLength = z.number().int().min(1).max(10_000);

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
    s: sizeIndex,
    p: points,
  }),
  // w and h are the eraser's size on the sender's board, so it rubs out the same part of the picture on both screens.
  z.object({ v: z.literal(1), t: z.literal("erase"), id: strokeId, s: sizeIndex, w: boardLength, h: boardLength, p: points }),
]);
export type DrawMessage = z.infer<typeof drawMessageSchema>;
export type Stroke = { id: string; c: number; s: number; p: number[]; mine: boolean; erase?: { w: number; h: number } };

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
    case "seg":
    case "erase": {
      const i = strokes.findIndex((s) => s.id === m.id);
      if (i === -1) {
        const look = m.t === "seg" ? { c: m.c } : { c: 0, erase: { w: m.w, h: m.h } };
        return [...strokes.slice(-499), { id: m.id, s: m.s, p: m.p, mine, ...look }];
      }
      const next = strokes.slice();
      next[i] = { ...next[i]!, p: [...next[i]!.p, ...m.p].slice(-20_000) };
      return next;
    }
    default:
      return strokes;
  }
}

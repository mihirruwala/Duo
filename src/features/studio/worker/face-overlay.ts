/**
 * Face-anchored props drawn on a 2D canvas over the composited frame.
 *
 * Head pose from landmarks: roll from the eye line, scale from inter-eye distance, anchors from
 * forehead (10), nose tip (1) and the outer eye corners (33, 263). Offsets are expressed in units
 * of eye distance along the face's own axes, so props stay put as the head tilts and moves.
 */
import type { FaceFilterId, SofaSide } from "@/shared/studio";

export type Landmark = { x: number; y: number; z?: number };

type Part = { sprite: string; anchor: "eyes" | "nose" | "forehead" | "chin"; width: number; dx: number; dy: number };

const PARTS: Partial<Record<FaceFilterId, Part[]>> = {
  sunglasses: [{ sprite: "sunglasses", anchor: "eyes", width: 2.35, dx: 0, dy: 0.05 }],
  "big-glasses": [{ sprite: "big-glasses", anchor: "eyes", width: 2.7, dx: 0, dy: 0.1 }],
  dog: [
    { sprite: "dog-ear-l", anchor: "forehead", width: 1.15, dx: -1.1, dy: -0.2 },
    { sprite: "dog-ear-r", anchor: "forehead", width: 1.15, dx: 1.1, dy: -0.2 },
    { sprite: "dog-nose", anchor: "nose", width: 0.95, dx: 0, dy: 0.05 },
  ],
  cat: [
    { sprite: "cat-ear-l", anchor: "forehead", width: 0.95, dx: -0.75, dy: -0.75 },
    { sprite: "cat-ear-r", anchor: "forehead", width: 0.95, dx: 0.75, dy: -0.75 },
    { sprite: "cat-whiskers", anchor: "nose", width: 2.5, dx: 0, dy: 0.12 },
  ],
  "paper-bag": [{ sprite: "paper-bag", anchor: "eyes", width: 3.1, dx: 0, dy: 0.12 }],
  crown: [{ sprite: "crown", anchor: "forehead", width: 2.1, dx: 0, dy: -0.95 }],
};

export type FacePose = {
  cx: number;
  cy: number;
  angle: number;
  d: number;
  anchors: Record<Part["anchor"], { x: number; y: number }>;
  /** 0 = open, 1 = closed (each eye), and how far the mouth is open. */
  blink: [number, number];
  mouth: number;
};

export function poseFrom(lm: Landmark[], w: number, h: number): FacePose | null {
  const p = (i: number) => (lm[i] ? { x: lm[i]!.x * w, y: lm[i]!.y * h } : null);
  const l = p(33);
  const r = p(263);
  const nose = p(1);
  const forehead = p(10);
  const chin = p(152);
  if (!l || !r || !nose || !forehead || !chin) return null;
  const d = Math.hypot(r.x - l.x, r.y - l.y);
  if (d < 4) return null;
  const eyes = { x: (l.x + r.x) / 2, y: (l.y + r.y) / 2 };
  const gap = (a: number, b: number) => {
    const [q, s] = [p(a), p(b)];
    return q && s ? Math.hypot(q.x - s.x, q.y - s.y) / d : 0;
  };
  // Lid and lip distances in units of eye distance, so they don't depend on how close you sit.
  const closed = (open: number) => Math.min(1, Math.max(0, (0.085 - open) / 0.045));
  return {
    cx: eyes.x,
    cy: eyes.y,
    angle: Math.atan2(r.y - l.y, r.x - l.x),
    d,
    anchors: { eyes, nose, forehead, chin },
    blink: [closed(gap(159, 145)), closed(gap(386, 374))],
    mouth: Math.min(1, Math.max(0, (gap(13, 14) - 0.03) / 0.4)),
  };
}

/** Exponential smoothing so props don't jitter frame to frame. */
export function smoothPose(prev: FacePose | null, next: FacePose, alpha = 0.55): FacePose {
  if (!prev) return next;
  const mix = (a: number, b: number) => a + (b - a) * alpha;
  const mixPt = (a: { x: number; y: number }, b: { x: number; y: number }) => ({ x: mix(a.x, b.x), y: mix(a.y, b.y) });
  let da = next.angle - prev.angle;
  if (da > Math.PI) da -= 2 * Math.PI;
  if (da < -Math.PI) da += 2 * Math.PI;
  return {
    cx: mix(prev.cx, next.cx),
    cy: mix(prev.cy, next.cy),
    angle: prev.angle + da * alpha,
    d: mix(prev.d, next.d),
    anchors: {
      eyes: mixPt(prev.anchors.eyes, next.anchors.eyes),
      nose: mixPt(prev.anchors.nose, next.anchors.nose),
      forehead: mixPt(prev.anchors.forehead, next.anchors.forehead),
      chin: mixPt(prev.anchors.chin, next.anchors.chin),
    },
    // Blinks are quick: no smoothing, or they'd never close.
    blink: next.blink,
    mouth: mix(prev.mouth, next.mouth),
  };
}

export function drawFaceFilter(
  ctx: OffscreenCanvasRenderingContext2D,
  filter: FaceFilterId,
  pose: FacePose,
  sprites: Record<string, ImageBitmap>,
  time: number,
  stage: { w: number; h: number; sofa: SofaSide | null },
) {
  const parts = PARTS[filter];
  if (parts) {
    for (const part of parts) {
      const img = sprites[part.sprite];
      if (!img) continue;
      const a = pose.anchors[part.anchor];
      const w = part.width * pose.d;
      const h = (w * img.height) / img.width;
      ctx.save();
      ctx.translate(a.x, a.y);
      ctx.rotate(pose.angle);
      ctx.drawImage(img, part.dx * pose.d - w / 2, part.dy * pose.d - h / 2, w, h);
      ctx.restore();
    }
    return;
  }
  if (filter === "cushion") return drawCushion(ctx, pose, stage.sofa);
  if (filter === "tin-can") return drawTinCan(ctx, pose, sprites["tin-can"], time, stage);
  if (filter === "elephant") return drawElephant(ctx, pose, sprites["elephant-ear"], time);
  if (filter === "cooker") return drawCooker(ctx, pose, sprites.cooker, sprites["cooker-whistle"], time);
  if (filter === "hearts") return drawHearts(ctx, pose, sprites.heart, time);
  if (filter === "confetti") return drawConfetti(ctx, pose, time);
}

/** Ears that flap and a trunk that swings. Open your mouth and the trunk goes up. */
function drawElephant(ctx: OffscreenCanvasRenderingContext2D, pose: FacePose, ear: ImageBitmap | undefined, time: number) {
  if (!ear) return;
  const { d } = pose;
  ctx.save();
  ctx.translate(pose.anchors.eyes.x, pose.anchors.eyes.y);
  ctx.rotate(pose.angle);
  const flap = 0.86 + 0.14 * Math.sin(time * 3) - 0.12 * pose.mouth;
  const [w, h] = [d * 1.75, (d * 1.75 * ear.height) / ear.width];
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(side * d * 0.86, d * 0.05);
    // The art is a left ear, hinged on its right edge.
    ctx.scale(-side * flap, 1);
    ctx.drawImage(ear, -w, -h * 0.5, w, h);
    ctx.restore();
  }
  ctx.restore();

  // The trunk: discs along a line that bends a little more at every step.
  ctx.save();
  ctx.translate(pose.anchors.nose.x, pose.anchors.nose.y);
  ctx.rotate(pose.angle);
  const steps = 26;
  const bend = Math.sin(time * 1.7) * 0.022 * (1 - pose.mouth) + 0.02 + pose.mouth * 0.115;
  const discs: { x: number; y: number; r: number; a: number }[] = [];
  let [x, y, a] = [0, -d * 0.06, Math.PI / 2];
  for (let i = 0; i <= steps; i++) {
    const k = i / steps;
    discs.push({ x, y, a, r: d * (0.29 - 0.13 * k) });
    x += Math.cos(a) * d * 0.07;
    y += Math.sin(a) * d * 0.07;
    a -= bend * (0.4 + 1.2 * k);
  }
  const edge = d * 0.04;
  for (const [grow, fill] of [
    [edge, INK],
    [0, "#8fa3b8"],
  ] as const) {
    ctx.fillStyle = fill;
    for (const c of discs) {
      ctx.beginPath();
      ctx.arc(c.x, c.y, c.r + grow, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.strokeStyle = "#6f859c";
  ctx.lineWidth = d * 0.03;
  ctx.lineCap = "round";
  for (let i = 4; i < steps - 1; i += 3) {
    const c = discs[i]!;
    ctx.beginPath();
    ctx.arc(c.x - Math.cos(c.a) * c.r * 0.6, c.y - Math.sin(c.a) * c.r * 0.6, c.r * 0.85, c.a - 0.6, c.a + 0.6);
    ctx.stroke();
  }
  const tip = discs[steps]!;
  ctx.fillStyle = INK;
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(tip.x - Math.sin(tip.a) * s * tip.r * 0.38, tip.y + Math.cos(tip.a) * s * tip.r * 0.38, tip.r * 0.17, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** A pressure cooker for a hat. It simmers while you listen, and blows its whistle when you open your mouth. */
function drawCooker(
  ctx: OffscreenCanvasRenderingContext2D,
  pose: FacePose,
  pot: ImageBitmap | undefined,
  whistle: ImageBitmap | undefined,
  time: number,
) {
  if (!pot || !whistle) return;
  const { d, mouth } = pose;
  const w = d * 2.7;
  const h = (w * pot.height) / pot.width;
  const boil = Math.min(1, mouth * 2.2);
  ctx.save();
  ctx.translate(pose.anchors.forehead.x, pose.anchors.forehead.y);
  ctx.rotate(pose.angle + Math.sin(time * 41) * 0.022 * boil);
  ctx.translate(0, d * 0.3);
  const top = -h * 0.85;
  // Steam goes out to both sides, so you still see it when your head is near the top of the picture.
  const puffs = 14;
  for (let i = 0; i < puffs; i++) {
    const phase = (time * (0.35 + 0.75 * boil) + i / puffs) % 1;
    const side = i % 2 ? 1 : -1;
    const reach = 0.25 + 1.75 * boil;
    const r = d * (0.09 + 0.3 * phase) * (0.55 + 0.6 * boil);
    ctx.globalAlpha = (0.25 + 0.6 * boil) * Math.sin(Math.PI * Math.min(1, phase + 0.12));
    ctx.fillStyle = "#fff6ea";
    ctx.beginPath();
    ctx.arc(
      side * phase * reach * d,
      top - d * (0.12 + phase * 0.42) + Math.sin(i * 2.4 + time * 2) * d * 0.06,
      r,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  const ww = d * 0.52;
  const wh = (ww * whistle.height) / whistle.width;
  ctx.save();
  ctx.translate(0, top + d * 0.08 - boil * d * (0.1 + 0.05 * Math.sin(time * 37)));
  ctx.rotate(Math.sin(time * 29) * 0.14 * boil);
  ctx.drawImage(whistle, -ww / 2, -wh, ww, wh);
  ctx.restore();
  ctx.drawImage(pot, -w / 2, -h, w, h);
  ctx.restore();
}

function drawHearts(ctx: OffscreenCanvasRenderingContext2D, pose: FacePose, heart: ImageBitmap | undefined, time: number) {
  if (!heart) return;
  const n = 9;
  for (let i = 0; i < n; i++) {
    const phase = (time * 0.35 + i / n) % 1; // 0 → 1 as a heart rises
    const side = i % 2 === 0 ? -1 : 1;
    const spread = (0.9 + (i % 3) * 0.45) * pose.d;
    const x = pose.anchors.forehead.x + side * spread + Math.sin(time * 2 + i) * 0.25 * pose.d;
    const y = pose.anchors.nose.y + pose.d * 0.8 - phase * pose.d * 4.2;
    const s = pose.d * (0.32 + 0.12 * Math.sin(i * 1.7)) * (0.6 + 0.4 * Math.sin(phase * Math.PI));
    ctx.globalAlpha = Math.sin(phase * Math.PI);
    ctx.drawImage(heart, x - s / 2, y - s / 2, s, s);
  }
  ctx.globalAlpha = 1;
}

const CONFETTI_COLORS = ["#ea5a3d", "#9dc0e6", "#ffc659", "#fff6ea", "#6a9a5c", "#3f6fb0"];

function drawConfetti(ctx: OffscreenCanvasRenderingContext2D, pose: FacePose, time: number) {
  const n = 42;
  const width = pose.d * 6;
  for (let i = 0; i < n; i++) {
    const seed = (i * 9301 + 49297) % 233280;
    const r = seed / 233280;
    const fall = (time * (0.25 + r * 0.25) + r) % 1;
    const x = pose.anchors.forehead.x - width / 2 + ((r * 7.3) % 1) * width + Math.sin(time * 3 + i) * pose.d * 0.15;
    const y = pose.anchors.forehead.y - pose.d * 3 + fall * pose.d * 5.5;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(time * (2 + r * 4) + i);
    ctx.fillStyle = CONFETTI_COLORS[i % CONFETTI_COLORS.length]!;
    ctx.globalAlpha = 0.95 * Math.sin(fall * Math.PI);
    ctx.fillRect(-pose.d * 0.09, -pose.d * 0.045, pose.d * 0.18, pose.d * 0.09);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

const INK = "#2e0d17";

/** Your head becomes your cushion from the logo. It blinks when you blink and its mouth opens when you talk. */
function drawCushion(ctx: OffscreenCanvasRenderingContext2D, pose: FacePose, sofa: SofaSide | null) {
  const { d } = pose;
  const { forehead, chin } = pose.anchors;
  const w = d * 3.2;
  const h = d * 3.15;
  const [fill, shade, light] = sofa === "right" ? ["#9dc0e6", "#7ba3cf", "#b9d3ee"] : ["#ea5a3d", "#c9432a", "#f47c60"];
  ctx.save();
  ctx.translate((forehead.x + chin.x) / 2, (forehead.y + chin.y) / 2);
  ctx.rotate(pose.angle);
  ctx.translate(0, -d * 0.34);
  // Sides that puff out a little between the corners, like a stuffed cushion.
  const outline = (k: number) => {
    const [x, y, c] = [(w / 2) * k, (h / 2) * k, d * 0.5 * k];
    const puff = d * 0.1 * k;
    ctx.beginPath();
    ctx.moveTo(-x + c, -y);
    ctx.quadraticCurveTo(0, -y - puff, x - c, -y);
    ctx.quadraticCurveTo(x, -y, x, -y + c);
    ctx.quadraticCurveTo(x + puff, 0, x, y - c);
    ctx.quadraticCurveTo(x, y, x - c, y);
    ctx.quadraticCurveTo(0, y + puff, -x + c, y);
    ctx.quadraticCurveTo(-x, y, -x, y - c);
    ctx.quadraticCurveTo(-x - puff, 0, -x, -y + c);
    ctx.quadraticCurveTo(-x, -y, -x + c, -y);
    ctx.closePath();
  };
  outline(1);
  ctx.fillStyle = shade;
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.translate(-d * 0.07, -d * 0.09);
  outline(0.985);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();
  // A stitched seam
  outline(0.89);
  ctx.setLineDash([d * 0.11, d * 0.09]);
  ctx.lineCap = "round";
  ctx.lineWidth = d * 0.03;
  ctx.strokeStyle = light;
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = INK;
  pose.blink.forEach((closed, i) => {
    const r = d * 0.17;
    ctx.beginPath();
    ctx.ellipse((i ? 1 : -1) * d * 0.5, -d * 0.04, r, Math.max(r * (1 - closed), d * 0.025), 0, 0, Math.PI * 2);
    ctx.fill();
  });
  const open = pose.mouth;
  if (open > 0.06) {
    ctx.beginPath();
    ctx.ellipse(0, d * 0.62, d * (0.2 + 0.06 * open), d * (0.05 + 0.36 * open), 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(0, d * 0.46, d * 0.22, 0.25 * Math.PI, 0.75 * Math.PI);
    ctx.lineWidth = d * 0.055;
    ctx.strokeStyle = INK;
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * A tin can at your ear with a string that runs off towards your person. On the sofa both strings end at the same
 * point on the seam, so if you both pick one up, it's one line between you.
 */
function drawTinCan(
  ctx: OffscreenCanvasRenderingContext2D,
  pose: FacePose,
  can: ImageBitmap | undefined,
  time: number,
  { w, h, sofa }: { w: number; h: number; sofa: SofaSide | null },
) {
  if (!can) return;
  const { d } = pose;
  // The sofa picture is mirrored, so there "towards them" is the other way round for each side.
  const dir = sofa === "left" ? -1 : sofa === "right" ? 1 : -1;
  const ux = Math.cos(pose.angle);
  const uy = Math.sin(pose.angle);
  const at = (dx: number, dy: number) => ({
    x: pose.anchors.eyes.x + (dx * ux - dy * uy) * d,
    y: pose.anchors.eyes.y + (dx * uy + dy * ux) * d,
  });
  const ear = at(dir * 1.18, 0.42);
  const back = at(dir * 1.7, 0.42);
  // The middle 8:9 of the frame is what the sofa shows; its edge is the seam.
  const seam = { x: w / 2 + dir * Math.min(w / 2, (h * 4) / 9), y: h * (0.68 + 0.008 * Math.sin(time * 1.6)) };
  ctx.beginPath();
  ctx.moveTo(back.x, back.y);
  // Flat where it meets the seam, so the two halves make one curve.
  ctx.quadraticCurveTo((back.x * 2 + seam.x) / 3, seam.y, seam.x, seam.y);
  ctx.lineTo(dir < 0 ? 0 : w, seam.y);
  ctx.lineCap = "round";
  ctx.lineWidth = Math.max(3, h * 0.011);
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.lineWidth = Math.max(2, h * 0.0065);
  ctx.strokeStyle = "#fff0c9";
  ctx.stroke();
  const cw = d * 1.15;
  const ch = (cw * can.height) / can.width;
  ctx.save();
  ctx.translate(ear.x, ear.y);
  ctx.rotate(pose.angle);
  ctx.scale(dir, 1);
  ctx.drawImage(can, -cw * 0.42, -ch / 2, cw, ch);
  ctx.restore();
}

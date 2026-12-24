import { CanvasTexture, SRGBColorSpace } from "three";
import { P } from "./palette";

/** Things drawn flat and stuck onto the 3D scene: the film, the picture, the note, the pin board. */
type Ctx = CanvasRenderingContext2D;

export function surface(width: number, height: number, paint: (ctx: Ctx) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  paint(ctx);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return { canvas, ctx, texture };
}

/** The page's own display face, so lettering in the scene matches the headings. */
const face = () => getComputedStyle(document.documentElement).getPropertyValue("--font-bricolage") || "sans-serif";
const paper = (c: Ctx, color: string = P.paper) => {
  c.fillStyle = color;
  c.fillRect(0, 0, c.canvas.width, c.canvas.height);
};

export function drawLabel(c: Ctx, text: string) {
  c.clearRect(0, 0, c.canvas.width, c.canvas.height);
  c.fillStyle = P.paper;
  c.font = `700 74px ${face()}`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText(text, c.canvas.width / 2, c.canvas.height / 2 + 4);
}

/** One heart across both rooms: each half-picture holds half of it. */
export function drawHeart(c: Ctx) {
  const { width: w, height: h } = c.canvas;
  paper(c);
  c.strokeStyle = P.mumbai;
  c.lineWidth = 30;
  c.lineCap = c.lineJoin = "round";
  const [x, y, s] = [w / 2, h * 0.36, h * 0.33];
  c.beginPath();
  c.moveTo(x, y + s * 1.28);
  c.bezierCurveTo(x - s * 1.9, y + s * 0.2, x - s * 1.05, y - s * 0.95, x, y);
  c.bezierCurveTo(x + s * 1.05, y - s * 0.95, x + s * 1.9, y + s * 0.2, x, y + s * 1.28);
  c.stroke();
}

export function drawNote(c: Ctx) {
  paper(c);
  c.fillStyle = P.ink;
  c.font = `700 74px ${face()}`;
  c.textAlign = "center";
  c.fillText("are you", 230, 150);
  c.fillText("still up?", 230, 232);
}

export function drawList(c: Ctx) {
  paper(c);
  const w = c.canvas.width;
  c.fillStyle = P.ink;
  c.font = `700 40px ${face()}`;
  c.fillText("When we meet", 34, 90);
  c.font = `500 32px ${face()}`;
  ["Tarama", "B99 season 6", "Long long hug", "Travel the world"].forEach((t, i) => {
    const y = 160 + i * 74;
    c.lineWidth = 4;
    c.strokeStyle = P.ink;
    c.strokeRect(36, y - 26, 28, 28);
    c.fillText(t, 82, y);
    if (i === 0) {
      c.strokeStyle = P.mumbai;
      c.lineWidth = 7;
      c.beginPath();
      c.moveTo(38, y - 14);
      c.lineTo(48, y - 3);
      c.lineTo(72, y - 34);
      c.stroke();
    }
  });
  c.fillStyle = P.mumbai;
  c.fillRect(0, 0, w, 16);
}

export function drawPhoto(c: Ctx, kind: "sea" | "snow") {
  const { width: w, height: h } = c.canvas;
  paper(c, "#ffffff");
  const [x, y, pw, ph] = [w * 0.07, w * 0.07, w * 0.86, h * 0.76];
  c.save();
  c.beginPath();
  c.rect(x, y, pw, ph);
  c.clip();
  c.fillStyle = kind === "sea" ? "#f7a35f" : "#a9cbdc";
  c.fillRect(x, y, pw, ph);
  c.fillStyle = kind === "sea" ? "#fff0cf" : "#e8f3f7";
  c.beginPath();
  c.arc(x + pw * 0.66, y + ph * 0.42, pw * 0.13, 0, 7);
  c.fill();
  c.fillStyle = kind === "sea" ? P.sea : "#ffffff";
  c.fillRect(x, y + ph * 0.6, pw, ph);
  if (kind === "snow") {
    c.fillStyle = P.plant;
    for (const [tx, s] of [
      [0.25, 1],
      [0.48, 0.7],
      [0.8, 1.1],
    ] as const) {
      c.beginPath();
      c.moveTo(x + pw * tx, y + ph * (0.6 - 0.36 * s));
      c.lineTo(x + pw * (tx + 0.12 * s), y + ph * 0.66);
      c.lineTo(x + pw * (tx - 0.12 * s), y + ph * 0.66);
      c.fill();
    }
  }
  c.restore();
}

/** A small film about a train. Any second of it can be drawn on its own, so two screens always match. */
export function drawFilm(c: Ctx, t: number) {
  const { width: w, height: h } = c.canvas;
  const sky = c.createLinearGradient(0, 0, 0, h * 0.7);
  sky.addColorStop(0, "#2a5f7c");
  sky.addColorStop(0.6, "#f4a15c");
  sky.addColorStop(1, "#ffd99a");
  c.fillStyle = sky;
  c.fillRect(0, 0, w, h);
  c.fillStyle = "#fff0cf";
  c.beginPath();
  c.arc(w * 0.7 - t * 1.2, h * 0.4 + t * 0.6, 36, 0, 7);
  c.fill();
  const hills = (base: number, amp: number, speed: number, seed: number, color: string) => {
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(0, h);
    for (let x = 0; x <= w + 16; x += 16) {
      const q = x + t * speed;
      c.lineTo(x, base - amp * (Math.sin(q / (70 + seed * 20) + seed) + 0.5 * Math.sin(q / 37 + seed * 2)));
    }
    c.lineTo(w, h);
    c.fill();
  };
  hills(h * 0.56, 24, 16, 1, "#b9604f");
  hills(h * 0.68, 18, 40, 2, "#6d3547");
  const bob = Math.sin(t * 9) * 1.4;
  for (let i = 0; i < 3; i++) {
    const x = 90 + i * 142;
    c.fillStyle = P.torontoDeep;
    c.beginPath();
    c.roundRect(x, h * 0.62 + bob, 134, 50, i === 2 ? [6, 34, 6, 6] : 6);
    c.fill();
    c.fillStyle = "#ffe2a6";
    for (let k = 0; k < 3; k++) c.fillRect(x + 14 + k * 36, h * 0.62 + 12 + bob, 24, 16);
    c.fillStyle = P.mumbai;
    c.fillRect(x, h * 0.62 + 37 + bob, 134, 5);
  }
  c.fillStyle = "#2a1722";
  c.fillRect(0, h * 0.75, w, 8);
  for (let i = -1; i < 7; i++) c.fillRect(i * 120 + 120 - ((t * 190) % 120), h * 0.75, 12, h * 0.25);
  hills(h * 0.95, 8, 230, 4, "#190d16");
}

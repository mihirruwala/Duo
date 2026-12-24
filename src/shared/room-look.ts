/**
 * Room looks: a chat wallpaper and an accent colour, shared by both people in a room.
 * All CSS, no image files. Wallpapers stay dark so messages remain easy to read.
 * The database stores only the ids; unknown ids fall back to the defaults.
 */

export type Wallpaper = { id: string; label: string; image: string; size?: string };
export type Accent = { id: string; label: string; main: string; strong: string };

const heart = (fill: string) =>
  `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='56' height='56' viewBox='0 0 56 56'><path fill='${fill}' d='M14 20c-2-4-8-4-8 1 0 4 8 9 8 9s8-5 8-9c0-5-6-5-8-1z'/><path fill='${fill}' d='M42 48c-1.5-3-6-3-6 .8 0 3 6 6.7 6 6.7s6-3.7 6-6.7c0-3.8-4.5-3.8-6-.8z' transform='translate(0 -14)'/></svg>`,
  )}")`;

export const WALLPAPERS: Wallpaper[] = [
  { id: "none", label: "Plain", image: "none" },
  { id: "dusk", label: "Dusk", image: "linear-gradient(180deg, #1f3f73 0%, #4b2a4a 55%, #6e2a26 100%)" },
  { id: "sunset", label: "Sunset", image: "linear-gradient(180deg, #5a1a2b 0%, #83301f 60%, #8a4a17 100%)" },
  { id: "ocean", label: "Ocean", image: "linear-gradient(180deg, #1c4672 0%, #163659 45%, #0f2743 100%)" },
  { id: "forest", label: "Forest", image: "linear-gradient(180deg, #1d3a2b 0%, #234a33 60%, #2f5a3a 100%)" },
  {
    id: "stars",
    label: "Stars",
    image:
      "radial-gradient(1.2px 1.2px at 20px 30px, oklch(1 0 0 / 55%), transparent), radial-gradient(1px 1px at 90px 80px, oklch(1 0 0 / 40%), transparent), radial-gradient(1.5px 1.5px at 140px 20px, oklch(1 0 0 / 50%), transparent), radial-gradient(1px 1px at 60px 140px, oklch(1 0 0 / 35%), transparent), linear-gradient(180deg, #14213f, #1c2c52)",
    size: "160px 160px, 160px 160px, 160px 160px, 160px 160px, 100% 100%",
  },
  { id: "hearts", label: "Hearts", image: heart("rgba(247,144,119,0.16)"), size: "56px 56px" },
  {
    id: "grid",
    label: "Notebook",
    image:
      "linear-gradient(rgb(255 246 234 / 7%) 1px, transparent 1px), linear-gradient(90deg, rgb(255 246 234 / 7%) 1px, transparent 1px)",
    size: "24px 24px",
  },
];

export const ACCENTS: Accent[] = [
  { id: "coral", label: "Tomato", main: "#f0694c", strong: "#f58468" },
  { id: "rose", label: "Rose", main: "#f0a3b4", strong: "#f6bcc9" },
  { id: "violet", label: "Clay", main: "#d9a07c", strong: "#e5b797" },
  { id: "sky", label: "Sky", main: "#8fb8e8", strong: "#aecdf0" },
  { id: "mint", label: "Leaf", main: "#97c78c", strong: "#b0d8a7" },
  { id: "sun", label: "Butter", main: "#ffc659", strong: "#ffd88c" },
];

export type RoomLook = { wallpaper: string; accent: string };
export const DEFAULT_LOOK: RoomLook = { wallpaper: "none", accent: "coral" };

export const wallpaperFor = (id: string | undefined) => WALLPAPERS.find((w) => w.id === id) ?? WALLPAPERS[0]!;
export const accentFor = (id: string | undefined) => ACCENTS.find((a) => a.id === id) ?? ACCENTS[0]!;

/**
 * CSS variables for a chat panel. The accent is your own bubbles and the send button; theirs stay winter blue,
 * or turn tomato when the accent is blue, so the two of you never look alike.
 */
export function lookStyle(look: RoomLook): Record<string, string> {
  const w = wallpaperFor(look.wallpaper);
  const a = accentFor(look.accent);
  return {
    "--duo-coral": a.main,
    "--duo-coral-strong": a.strong,
    "--primary": a.main,
    "--primary-hover": a.strong,
    "--them": a.id === "sky" ? "#f0896f" : "#afcff0",
    "--room-wallpaper": w.image,
    "--room-wallpaper-size": w.size ?? "cover",
  };
}

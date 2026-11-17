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
  {
    id: "dusk",
    label: "Dusk",
    image:
      "radial-gradient(120% 80% at 0% 0%, oklch(0.74 0.165 30 / 22%), transparent 60%), radial-gradient(120% 80% at 100% 100%, oklch(0.72 0.15 292 / 22%), transparent 60%)",
  },
  {
    id: "sunset",
    label: "Sunset",
    image: "linear-gradient(180deg, oklch(0.5 0.12 300 / 30%) 0%, oklch(0.55 0.14 20 / 22%) 60%, oklch(0.7 0.14 60 / 18%) 100%)",
  },
  {
    id: "ocean",
    label: "Ocean",
    image:
      "radial-gradient(100% 70% at 50% 110%, oklch(0.6 0.12 220 / 30%), transparent 70%), linear-gradient(180deg, oklch(0.3 0.06 250 / 40%), oklch(0.3 0.08 220 / 25%))",
  },
  {
    id: "forest",
    label: "Forest",
    image:
      "radial-gradient(90% 60% at 20% 100%, oklch(0.55 0.12 150 / 28%), transparent 70%), linear-gradient(180deg, oklch(0.28 0.05 160 / 35%), transparent)",
  },
  {
    id: "stars",
    label: "Stars",
    image:
      "radial-gradient(1.2px 1.2px at 20px 30px, oklch(1 0 0 / 55%), transparent), radial-gradient(1px 1px at 90px 80px, oklch(1 0 0 / 40%), transparent), radial-gradient(1.5px 1.5px at 140px 20px, oklch(1 0 0 / 50%), transparent), radial-gradient(1px 1px at 60px 140px, oklch(1 0 0 / 35%), transparent), linear-gradient(180deg, oklch(0.22 0.05 270 / 60%), oklch(0.2 0.04 300 / 30%))",
    size: "160px 160px, 160px 160px, 160px 160px, 160px 160px, 100% 100%",
  },
  { id: "hearts", label: "Hearts", image: heart("rgba(255,140,190,0.10)"), size: "56px 56px" },
  {
    id: "grid",
    label: "Notebook",
    image:
      "linear-gradient(oklch(1 0 0 / 5%) 1px, transparent 1px), linear-gradient(90deg, oklch(1 0 0 / 5%) 1px, transparent 1px)",
    size: "24px 24px",
  },
];

export const ACCENTS: Accent[] = [
  { id: "coral", label: "Coral", main: "oklch(0.74 0.165 30)", strong: "oklch(0.68 0.19 28)" },
  { id: "rose", label: "Rose", main: "oklch(0.74 0.16 355)", strong: "oklch(0.68 0.19 355)" },
  { id: "violet", label: "Violet", main: "oklch(0.72 0.15 292)", strong: "oklch(0.66 0.18 292)" },
  { id: "sky", label: "Sky", main: "oklch(0.76 0.12 235)", strong: "oklch(0.7 0.14 235)" },
  { id: "mint", label: "Mint", main: "oklch(0.8 0.13 168)", strong: "oklch(0.74 0.15 168)" },
  { id: "sun", label: "Sun", main: "oklch(0.84 0.14 85)", strong: "oklch(0.78 0.16 80)" },
];

export type RoomLook = { wallpaper: string; accent: string };
export const DEFAULT_LOOK: RoomLook = { wallpaper: "none", accent: "coral" };

export const wallpaperFor = (id: string | undefined) => WALLPAPERS.find((w) => w.id === id) ?? WALLPAPERS[0]!;
export const accentFor = (id: string | undefined) => ACCENTS.find((a) => a.id === id) ?? ACCENTS[0]!;

/** CSS variables for a chat panel. Overriding the coral tokens recolours everything coral inside it. */
export function lookStyle(look: RoomLook): Record<string, string> {
  const w = wallpaperFor(look.wallpaper);
  const a = accentFor(look.accent);
  return {
    "--duo-coral": a.main,
    "--duo-coral-strong": a.strong,
    "--room-wallpaper": w.image,
    "--room-wallpaper-size": w.size ?? "cover",
  };
}

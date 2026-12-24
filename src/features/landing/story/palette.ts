/**
 * Every colour in the 3D scene. Mumbai is tomato red, Toronto is winter blue, and what they share is ochre.
 * The page's own copies of these live beside `.story` in globals.css.
 */
export const P = {
  mumbai: "#ea5a3d",
  mumbaiDeep: "#a52f24",
  toronto: "#9dc0e6",
  torontoDeep: "#3c66a8",
  shared: "#e6a23c",
  sharedLight: "#f0b655",
  accent: "#ffc659",
  paper: "#fff6ea",
  ink: "#2e0d17",
  wood: "#b97a4b",
  woodDark: "#74402c",
  door: "#2f569a",
  doorPanel: "#4470b8",
  plant: "#4d7a4a",
  plantLight: "#6a9a5c",
  tin: "#d5dadb",
  sea: "#2b659c",
} as const;

/** What the page itself is painted with, chapter by chapter: night, open sea, a noon sky. */
export const GROUND = { night: "#4b1322", sea: "#163659", noon: "#ffd383", dusk: "#1f3f73" } as const;

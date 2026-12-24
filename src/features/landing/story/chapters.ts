import { GROUND } from "./palette";

type V3 = readonly [number, number, number];
export type Shot = {
  eye: V3;
  look: V3;
  /** Coordinates are relative to something that moves. */
  follow?: "note" | "toronto";
  /** Push the picture away from the words, as a share of the screen (right, down). */
  shift: readonly [number, number];
};
export type ChapterId = "cans" | "away" | "there" | "together" | "watch" | "draw" | "notes" | "hours" | "more" | "keys" | "start";
export type Chapter = {
  id: ChapterId;
  /** How far apart the rooms are; 0 = one room. */
  gap: number;
  /** Phones stack the rooms, so they may need a different distance. */
  phoneGap?: number;
  /** Where the note is: 0..1 along the string, 2 = on the pin board. */
  note: number;
  backdrop: string;
  wide: Shot;
  phone: Shot;
};

/** The story, one entry per chapter. The scene blends between neighbours as the page scrolls. */
export const CHAPTERS: readonly Chapter[] = [
  {
    id: "cans",
    gap: 2.3,
    phoneGap: 1.25,
    note: 0.5,
    backdrop: GROUND.night,
    wide: { eye: [0, 1.75, 9.6], look: [0, 1.15, 0], shift: [0, 0.08] },
    phone: { eye: [0, 1.6, 18.2], look: [0, 0.9, 0], shift: [0, 0.208] },
  },
  {
    id: "away",
    gap: 12,
    note: 0.5,
    backdrop: GROUND.sea,
    wide: { eye: [0, 0.9, 7.2], look: [0, 0.1, 0], follow: "note", shift: [0.12, 0.13] },
    phone: { eye: [0, 0.6, 9], look: [0, 0, 0], follow: "note", shift: [0.27, 0.1] },
  },
  {
    id: "there",
    gap: 12,
    note: 0.985,
    backdrop: GROUND.noon,
    wide: { eye: [-1.6, 2.3, 10.4], look: [0, 1, 0], follow: "toronto", shift: [0.19, 0.1] },
    phone: { eye: [-1, 2.2, 10.5], look: [0, 1.1, 0], follow: "toronto", shift: [0, 0.16] },
  },
  {
    id: "together",
    gap: 0,
    note: 2,
    backdrop: GROUND.night,
    wide: { eye: [0, 3, 13], look: [0, 1, 0], shift: [0, 0.145] },
    phone: { eye: [0, 2.8, 18.5], look: [0, 1.1, 0], shift: [0, 0.1] },
  },
  {
    id: "watch",
    gap: 0,
    note: 2,
    backdrop: GROUND.night,
    wide: { eye: [-1.55, 1.35, 3.1], look: [-3.1, 0.95, -1], shift: [-0.17, 0] },
    phone: { eye: [-1.7, 1.35, 3.1], look: [-3.2, 0.95, -1], shift: [0, -0.16] },
  },
  {
    id: "draw",
    gap: 0,
    note: 2,
    backdrop: GROUND.night,
    wide: { eye: [0.1, 1.75, 3.7], look: [0, 1.62, -1.5], shift: [0.17, 0] },
    phone: { eye: [0, 1.7, 6], look: [0, 1.55, -1.5], shift: [0, -0.18] },
  },
  {
    id: "notes",
    gap: 0,
    note: 2,
    backdrop: GROUND.night,
    wide: { eye: [2.7, 1.7, 2.35], look: [3.3, 1.55, -1.5], shift: [-0.17, 0] },
    phone: { eye: [2.8, 1.7, 3.1], look: [3.3, 1.5, -1.5], shift: [0, -0.18] },
  },
  {
    id: "hours",
    gap: 0,
    note: 2,
    backdrop: GROUND.night,
    wide: { eye: [-0.6, 3, 18.5], look: [0, 1.1, 0], shift: [0.19, 0] },
    phone: { eye: [0, 2.6, 14], look: [0, 1.1, 0], shift: [0, -0.27] },
  },
  {
    id: "more",
    gap: 0,
    note: 2,
    backdrop: GROUND.dusk,
    wide: { eye: [6.6, 4.4, 13.4], look: [0, 1, 0], shift: [-0.19, 0] },
    phone: { eye: [4.6, 3.4, 11.5], look: [0, 1, 0], shift: [0, -0.3] },
  },
  {
    id: "keys",
    gap: 0,
    note: 2,
    backdrop: GROUND.night,
    wide: { eye: [1.2, 1.55, 0.35], look: [4, 1.35, -0.2], shift: [0.17, 0] },
    phone: { eye: [0.9, 1.6, 0.4], look: [4, 1.4, -0.3], shift: [0, -0.24] },
  },
  {
    id: "start",
    gap: 0,
    note: 2,
    backdrop: GROUND.night,
    wide: { eye: [0, 3.6, 14.2], look: [0, 1.1, 0], shift: [0, 0.185] },
    phone: { eye: [0, 3.6, 18.5], look: [0, 1.1, 0], shift: [0, 0.3] },
  },
];

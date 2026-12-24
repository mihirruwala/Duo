import Image from "next/image";

/**
 * Stills of the landing page's 3D room, one for each thing that can be true about your person:
 *  - here: they're in the room, so it is one room
 *  - near: they're on DUO, lights on, but not in this room yet
 *  - away: their half is dark and their cushion is asleep
 *  - waiting: nobody has taken the other half
 * The first four are cut out, so they sit on any background.
 */
const STILLS = {
  here: { src: "/story/room-here.webp", width: 1600, height: 628 },
  near: { src: "/story/room-near.webp", width: 1600, height: 548 },
  away: { src: "/story/room-away.webp", width: 1600, height: 548 },
  waiting: { src: "/story/room-waiting.webp", width: 1600, height: 628 },
  cans: { src: "/story/room-cans.webp", width: 900, height: 570 },
  board: { src: "/story/room-board.webp", width: 900, height: 570 },
} as const;

export type RoomState = "here" | "near" | "away" | "waiting";

/** Decoration: the words next to it always say the same thing. */
export function RoomStill({
  state,
  className,
  sizes = "100vw",
  priority = false,
}: {
  state: keyof typeof STILLS;
  className?: string;
  sizes?: string;
  priority?: boolean;
}) {
  return <Image {...STILLS[state]} alt="" sizes={sizes} preload={priority} draggable={false} className={className} />;
}

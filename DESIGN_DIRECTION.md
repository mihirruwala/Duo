# DUO: Two cans and a string

One 3D scene stays on screen while the page scrolls. It tells one story: two halves of a room joined by a tin-can
phone, pulled 12,488 km apart, then pushed together into the room that DUO is.

## The story

1. It used to take two cans and a string
2. Then one of you moved away
3. Your bedtime is their lunch
4. So we made one room out of two (the big moment: rug, table, sofa and heart meet)
5. Watch the same second of the same film (the television in the room and the card share one clock)
6. Draw on the call (you can draw on the picture above the sofa)
7. Leave something for the morning (the note that crossed the sea is now on the pin board)
8. Find the hours you're both awake (the light in both halves follows the time you pick)
9. The rest of the evening
10. Two keys, no spares
11. Your half is ready

The thing that travels is the note, "are you still up?". It starts by Mumbai's can, crosses the sea on the string,
and ends up pinned to the shared board.

## Rules

- Mumbai is tomato red, Toronto is winter blue, and what they share (sofa, hours, main button) is ochre and butter.
  Around them: wine for night, navy for the sea, butter yellow for Toronto's noon. No other colour family.
- Each room holds one thing in the other room's colour: Mumbai's television is blue, Toronto's suitcase is red.
- Text on the scene is cream or near-black, whichever reads better on the colour behind it (`--story-ink`).
- The opening puts the words in the gap between the rooms, above the string. The cans start oversized and shrink.
- Words sit straight on the scene only where the background is calm, and they fade instead of sliding across the
  rooms. Everything else sits on a cream paper card.
- Headings: Bricolage Grotesque at its narrowest width. Body: Figtree.
- No native date picker. The calendar is DUO's own, and it marks the day Toronto changes its clocks.
- Every product claim is checked against the code. Calls are end-to-end encrypted by default; chat is not, and the page says so.
- Reduced motion: the scene jumps to each chapter and nothing loops. No WebGL: `public/story/room.webp` is shown.

## Inside the app

- Two surfaces. Wine is the night around the room; cream paper holds what you read and act on (cards, dialogs, menus,
  phone sheets). Put `.paper` on an element and everything inside it turns to ink on cream. The tokens are at the top of
  `src/app/globals.css`; components never name a surface themselves.
- The picture is the status. `src/components/duo/room-still.tsx` shows one room when your person is here, two rooms on a
  string when they are on DUO, a dark half when they are away, and a dashed outline when the seat is free. The words next
  to it always say the same thing.
- People are cushions: a rounded square in their own colour. With the camera off, it has eyes.
- One butter button per card, for the main action. In a call, butter means "on" and tomato means "off" or "leave".
- In chat, your bubbles take the room's accent (tomato by default) and theirs are winter blue.
- No blur, glow, gradient text or small uppercase labels. Names over video sit on solid wine chips.
- With the chat open on a wide screen, the room page moves over so the chat never covers Join.

## Playing together

- **Sit together** joins the two videos into one 16:9 picture with one sofa across the seam. Each device cuts its own person
  out and paints its half behind them, so both people see the same picture and nothing extra is uploaded. No cut-out
  (iPhone, hang-out mode, a slow computer): the video hangs in a frame on the wall. Camera off: their cushion sits down.
- The halves are `public/sofa/<side>-<sky>.webp`, rendered from the landing page's 3D scene. The window shows day, dusk or
  night by that person's own clock. The code is `src/features/call/fun/use-sofa.ts` and `[data-layout="sofa"]`.
- New face props come from the story (cushion, tin can, paper bag). If both people hold a tin can on the sofa, the strings
  meet in the middle.

## Where things are

`src/features/landing/story/`: `chapters.ts` (distance, note position, camera and colour for each chapter),
`palette.ts` (every colour in the scene), `scene.ts` (the rooms, built in code with three.js), `surfaces.ts` (film, note, list, photos), `story.tsx` (the page),
`hours.tsx` and `calendar.tsx`, `demos.tsx`. The pictures in `public/story/` are stills of the same scene; sign-in and
`/try` use them.

## What we looked at

By a Thread (scroll pulls one real object through the page), 100 Years Without Monet (entering a place), Beyond the
Groove (one object through several states), Dwell (a lit house at night). We borrowed how they work, not how they look.

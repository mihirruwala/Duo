"use client";

/**
 * Original vector art for face filters, rasterized once to ImageBitmaps on the main thread
 * (workers can't decode SVG) and transferred to the Studio worker.
 */
const INK = "#2e0d17";
const svg = (w: number, h: number, body: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`;

const ear = (fill: string, inner: string) =>
  svg(
    200,
    260,
    `<path d="M100 10 C40 30 10 120 30 230 C60 250 110 240 150 200 C190 140 170 40 100 10Z" fill="${fill}" stroke="${INK}" stroke-width="8"/><path d="M98 50 C60 70 50 140 64 205 C90 210 115 196 135 170 C150 120 140 70 98 50Z" fill="${inner}"/>`,
  );

const catEar = (fill: string) =>
  svg(
    200,
    200,
    `<path d="M20 190 L70 15 L185 160 Z" fill="${fill}" stroke="${INK}" stroke-width="9" stroke-linejoin="round"/><path d="M55 160 L78 65 L140 145 Z" fill="#ffb3c7"/>`,
  );

export const SPRITE_SVGS: Record<string, string> = {
  sunglasses: svg(
    480,
    170,
    `<path d="M20 40 H460" stroke="${INK}" stroke-width="16" stroke-linecap="round"/>
     <path d="M40 40 h160 q10 0 8 12 l-12 70 q-6 32 -46 32 h-50 q-40 0 -52 -36 l-16 -66 q-2 -12 8 -12z" fill="#2e0d17"/>
     <path d="M280 40 h160 q10 0 8 12 l-16 66 q-12 36 -52 36 h-50 q-40 0 -46 -32 l-12 -70 q-2 -12 8 -12z" fill="#2e0d17"/>
     <path d="M70 62 l40 0 -30 50z M310 62 l40 0 -30 50z" fill="#fff" opacity=".35"/>
     <path d="M208 52 q32 -20 64 0" stroke="${INK}" stroke-width="12" fill="none"/>`,
  ),
  "big-glasses": svg(
    520,
    260,
    `<circle cx="140" cy="130" r="112" fill="#fff" stroke="#ea5a3d" stroke-width="22"/>
     <circle cx="380" cy="130" r="112" fill="#fff" stroke="#ea5a3d" stroke-width="22"/>
     <circle cx="160" cy="145" r="58" fill="${INK}"/><circle cx="360" cy="145" r="58" fill="${INK}"/>
     <circle cx="180" cy="122" r="18" fill="#fff"/><circle cx="380" cy="122" r="18" fill="#fff"/>
     <path d="M232 110 q28 -22 56 0" stroke="#ea5a3d" stroke-width="18" fill="none" stroke-linecap="round"/>`,
  ),
  "dog-ear-l": ear("#b9805a", "#e0a985"),
  "dog-ear-r": ear("#b9805a", "#e0a985")
    .replace("<path", '<g transform="translate(200 0) scale(-1 1)"><path')
    .replace("</svg>", "</g></svg>"),
  "dog-nose": svg(
    240,
    200,
    `<ellipse cx="120" cy="70" rx="90" ry="60" fill="#1f1714"/>
     <ellipse cx="95" cy="50" rx="26" ry="14" fill="#fff" opacity=".35"/>
     <path d="M120 128 v20" stroke="#1f1714" stroke-width="10"/>
     <path d="M88 150 q32 52 64 0 z" fill="#ff7aa2" stroke="${INK}" stroke-width="6"/>`,
  ),
  "cat-ear-l": catEar("#ffc659"),
  "cat-ear-r": catEar("#ffc659")
    .replace("<path", '<g transform="translate(200 0) scale(-1 1)"><path')
    .replace("</svg>", "</g></svg>"),
  "cat-whiskers": svg(
    520,
    180,
    `<path d="M240 70 l20 18 l20 -18z" fill="#ff7aa2" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
     <g stroke="${INK}" stroke-width="7" stroke-linecap="round" fill="none">
       <path d="M200 95 Q110 70 20 70"/><path d="M200 110 Q110 110 15 125"/><path d="M205 125 Q120 150 40 175"/>
       <path d="M320 95 Q410 70 500 70"/><path d="M320 110 Q410 110 505 125"/><path d="M315 125 Q400 150 480 175"/>
     </g>`,
  ),
  crown: svg(
    420,
    260,
    `<path d="M30 230 L40 70 L130 150 L210 30 L290 150 L380 70 L390 230 Z" fill="#ffc659" stroke="${INK}" stroke-width="10" stroke-linejoin="round"/>
     <rect x="30" y="200" width="360" height="40" rx="10" fill="#e0a02f" stroke="${INK}" stroke-width="10"/>
     <circle cx="210" cy="140" r="22" fill="#ea5a3d" stroke="${INK}" stroke-width="7"/>
     <circle cx="110" cy="190" r="14" fill="#9dc0e6"/><circle cx="310" cy="190" r="14" fill="#9dc0e6"/>
     <circle cx="40" cy="70" r="16" fill="#ea5a3d" stroke="${INK}" stroke-width="7"/><circle cx="380" cy="70" r="16" fill="#ea5a3d" stroke="${INK}" stroke-width="7"/>
     <circle cx="210" cy="30" r="18" fill="#9dc0e6" stroke="${INK}" stroke-width="7"/>`,
  ),
  // Open end towards the ear (left), string side on the right; mirrored when it's held at the other ear.
  "tin-can": svg(
    300,
    230,
    `<path d="M52 22 H248 C272 22 284 62 284 115 S272 208 248 208 H52Z" fill="#e4dfd8" stroke="${INK}" stroke-width="9" stroke-linejoin="round"/>
     <path d="M96 26 H206 C218 60 218 170 206 204 H96 C108 170 108 60 96 26Z" fill="#ffc659"/>
     <path d="M72 40 C84 80 84 150 72 190 M228 40 C240 80 240 150 228 190" stroke="#b9b1a8" stroke-width="6" fill="none" stroke-linecap="round"/>
     <path d="M110 48 H200" stroke="#fff6ea" stroke-width="9" stroke-linecap="round" opacity=".7"/>
     <ellipse cx="52" cy="115" rx="30" ry="93" fill="#a89f96" stroke="${INK}" stroke-width="9"/>
     <ellipse cx="55" cy="115" rx="17" ry="70" fill="#4a121f"/>
     <circle cx="278" cy="115" r="9" fill="${INK}"/>`,
  ),
  // The eye holes are real holes: your own eyes look out.
  "paper-bag": svg(
    560,
    680,
    `<path fill-rule="evenodd" d="M52 74 L88 30 L122 66 L160 24 L200 62 L240 22 L282 60 L322 22 L362 62 L402 24 L438 66 L474 30 L508 74 L522 640 Q280 672 38 640Z
        M126 296 a64 46 0 1 0 128 0 a64 46 0 1 0 -128 0Z M306 296 a64 46 0 1 0 128 0 a64 46 0 1 0 -128 0Z"
        fill="#d9a066" stroke="${INK}" stroke-width="10" stroke-linejoin="round"/>
     <path d="M52 78 L78 640 M508 78 L484 640" stroke="#b97f49" stroke-width="7" fill="none"/>
     <path d="M130 150 L176 190 L150 220 M424 420 L390 470 L430 520 M120 520 L160 560" stroke="#b97f49" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
     <path d="M196 470 Q280 548 364 470" stroke="${INK}" stroke-width="18" fill="none" stroke-linecap="round"/>
     <circle cx="112" cy="420" r="26" fill="#ea5a3d"/><circle cx="448" cy="420" r="26" fill="#ea5a3d"/>`,
  ),
  "elephant-ear": svg(
    300,
    400,
    `<path d="M285 120 C250 20 120 -5 55 60 C-5 125 5 260 60 340 C105 400 170 390 195 330 C215 285 250 280 278 262 Q302 195 285 120Z" fill="#8fa3b8" stroke="${INK}" stroke-width="10" stroke-linejoin="round"/>
     <path d="M262 140 C225 65 135 50 88 98 C48 145 55 245 95 305 C125 345 155 335 172 295 C190 250 225 245 256 236 Q270 190 262 140Z" fill="#e9a7a0"/>`,
  ),
  cooker: svg(
    460,
    270,
    `<path d="M20 168 H120 V208 H36 Q20 208 20 188Z M440 168 H340 V208 H424 Q440 208 440 188Z" fill="#3a1a22" stroke="${INK}" stroke-width="9" stroke-linejoin="round"/>
     <path d="M78 150 H382 V222 Q382 258 340 258 H120 Q78 258 78 222Z" fill="#d6d1ca" stroke="${INK}" stroke-width="10" stroke-linejoin="round"/>
     <path d="M104 176 V216 Q104 234 122 236" stroke="#fff6ea" stroke-width="13" fill="none" stroke-linecap="round"/>
     <path d="M356 176 V218 Q354 235 334 238" stroke="#a89f96" stroke-width="12" fill="none" stroke-linecap="round"/>
     <path d="M88 126 Q110 66 230 62 Q350 66 372 126Z" fill="#e7e2db" stroke="${INK}" stroke-width="10" stroke-linejoin="round"/>
     <rect x="62" y="122" width="336" height="36" rx="16" fill="#ea5a3d" stroke="${INK}" stroke-width="10"/>
     <rect x="214" y="38" width="32" height="32" fill="#a89f96" stroke="${INK}" stroke-width="8"/>`,
  ),
  "cooker-whistle": svg(
    100,
    110,
    `<rect x="38" y="66" width="24" height="40" fill="#a89f96" stroke="${INK}" stroke-width="8"/>
     <path d="M14 34 Q14 8 50 8 Q86 8 86 34 V62 Q86 76 70 76 H30 Q14 76 14 62Z" fill="#ffc659" stroke="${INK}" stroke-width="9"/>
     <path d="M32 30 V54" stroke="#fff6ea" stroke-width="8" stroke-linecap="round"/>`,
  ),
  // Pink on purpose: these keep their own colours, not the room's.
  heart: svg(
    120,
    110,
    `<path d="M60 104 C18 74 4 48 14 28 C24 8 50 6 60 26 C70 6 96 8 106 28 C116 48 102 74 60 104Z" fill="#ff6b8b" stroke="#1a1420" stroke-width="5"/>
     <ellipse cx="38" cy="34" rx="10" ry="6" fill="#fff" opacity=".5"/>`,
  ),
};

async function rasterize(markup: string, maxSide = 512): Promise<ImageBitmap> {
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`;
  await img.decode();
  const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
  return createImageBitmap(img, {
    resizeWidth: Math.round(img.naturalWidth * scale),
    resizeHeight: Math.round(img.naturalHeight * scale),
  });
}

let spritesPromise: Promise<Record<string, ImageBitmap>> | null = null;
export function loadSprites(): Promise<Record<string, ImageBitmap>> {
  spritesPromise ??= Promise.all(Object.entries(SPRITE_SVGS).map(async ([k, v]) => [k, await rasterize(v)] as const)).then(
    Object.fromEntries,
  );
  return spritesPromise;
}

let bgPromise: Promise<Record<string, ImageBitmap>> | null = null;
export function loadBackgrounds(ids: readonly string[]): Promise<Record<string, ImageBitmap>> {
  bgPromise ??= Promise.all(
    ids.map(async (id) => {
      const img = new Image();
      img.src = `/backgrounds/${id}.svg`;
      await img.decode();
      return [id, await createImageBitmap(img, { resizeWidth: 1280, resizeHeight: 720 })] as const;
    }),
  ).then(Object.fromEntries);
  return bgPromise;
}

/** Copies so each worker gets its own transferable set (transfer detaches the original). */
export async function cloneAll(set: Record<string, ImageBitmap>): Promise<Record<string, ImageBitmap>> {
  const out: Record<string, ImageBitmap> = {};
  await Promise.all(Object.entries(set).map(async ([k, b]) => (out[k] = await createImageBitmap(b))));
  return out;
}

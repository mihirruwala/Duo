import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { skyAt } from "../sky";
import { P } from "./palette";
import { CHAPTERS, type ChapterId } from "./chapters";
import { drawFilm, drawHeart, drawLabel, drawList, drawNote, drawPhoto, surface } from "./surfaces";

/**
 * The landing page's world: two rooms cut in half, joined by a tin-can phone. Everything is built from code
 * (no model files). The page tells it where in the story it is (`setProgress`, in chapters) and it works out the
 * rooms, the string, the note, the light and the camera from that one number.
 */
export type StoryScene = {
  setProgress: (chapter: number) => void;
  setHours: (mumbai: number, toronto: number) => void;
  setFilm: (seconds: number) => void;
  pluck: () => void;
  clearDrawing: () => void;
  onDraw: (fn: () => void) => void;
  dispose: () => void;
};

const STORY_HOURS = [23.5, 13] as const;
const ROOM_W = 4;
const ROOM_D = 3.2;
const WALL_H = 2.75;
const TABLE_Y = 0.52;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const at = (id: ChapterId) => CHAPTERS.findIndex((c) => c.id === id);

export function createStory(
  canvas: HTMLCanvasElement,
  opts: { still: boolean; onBackdrop: (css: string, light: boolean) => void },
): StoryScene {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 120);

  // ── Small building helpers ──────────────────────────────────────────────
  const materials = new Map<string, THREE.MeshStandardMaterial>();
  const mat = (color: string, roughness = 0.82) => {
    const key = color + roughness;
    let m = materials.get(key);
    if (!m) materials.set(key, (m = new THREE.MeshStandardMaterial({ color, roughness })));
    return m;
  };
  type V3 = [number, number, number];
  const put = <T extends THREE.Object3D>(o: T, parent: THREE.Object3D, [x, y, z]: V3, rotY = 0) => {
    o.position.set(x, y, z);
    o.rotation.y = rotY;
    parent.add(o);
    return o;
  };
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material) => {
    const o = new THREE.Mesh(g, m);
    o.castShadow = o.receiveShadow = true;
    return o;
  };
  const box = (parent: THREE.Object3D, size: V3, pos: V3, color: string, r = 0.03, rotY = 0) =>
    put(mesh(new RoundedBoxGeometry(...size, 3, Math.min(r, Math.min(...size) / 2.01)), mat(color)), parent, pos, rotY);
  const cyl = (parent: THREE.Object3D, rt: number, rb: number, h: number, pos: V3, color: string, seg = 28) =>
    put(mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat(color)), parent, pos);
  const picture = (parent: THREE.Object3D, w: number, h: number, pos: V3, texture: THREE.Texture, rotY = 0) => {
    const o = put(
      mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: texture, roughness: 0.9 })),
      parent,
      pos,
      rotY,
    );
    o.castShadow = false;
    return o;
  };

  // ── One room. `side` is where the outer wall is: -1 Mumbai, +1 Toronto ───
  const wallDrawing = surface(1024, 576, drawHeart);
  const film = surface(640, 400, (c) => drawFilm(c, 0));

  function buildRoom(side: -1 | 1) {
    const g = new THREE.Group();
    const wall = side < 0 ? P.mumbai : P.toronto;
    const deep = side < 0 ? P.mumbaiDeep : P.torontoDeep;
    const inner = -side * 2; // local x of the cut edge
    const X = (fromCut: number) => inner + side * fromCut; // distance from the cut, towards the outer wall

    // Base and floorboards
    box(g, [ROOM_W, 0.42, ROOM_D + 0.2], [0, -0.33, 0], deep, 0.02);
    for (let i = 0; i < 8; i++) {
      const tone = ["#c98a58", "#bd7f4f", "#c58553", "#b67748"][(i * 3 + (side > 0 ? 1 : 0)) % 4]!;
      box(g, [ROOM_W, 0.12, 0.396], [0, -0.06, -1.4 + i * 0.4], tone, 0.008);
    }
    const plate = surface(512, 96, (c) => drawLabel(c, side < 0 ? "Mumbai" : "Toronto"));
    put(
      new THREE.Mesh(
        new THREE.PlaneGeometry(1.7, 0.32),
        new THREE.MeshBasicMaterial({ map: plate.texture, transparent: true, toneMapped: false }),
      ),
      g,
      [X(0.68), -0.33, ROOM_D / 2 + 0.106],
    );

    // Back wall around a window, and the outer side wall
    const wx = X(1.95);
    const [ww, wy, wh] = [1.1, 1.62, 1.1];
    const back = -ROOM_D / 2 - 0.07;
    const left = -2;
    const right = 2;
    const outline = new THREE.Shape(
      [
        [left, 0],
        [right, 0],
        [right, WALL_H],
        [left, WALL_H],
      ].map(([x, y]) => new THREE.Vector2(x, y)),
    );
    const [hx, hy] = [ww / 2, wh / 2];
    outline.holes.push(
      new THREE.Path(
        [
          [wx - hx, wy - hy],
          [wx - hx, wy + hy],
          [wx + hx, wy + hy],
          [wx + hx, wy - hy],
        ].map(([x, y]) => new THREE.Vector2(x, y)),
      ),
    );
    put(mesh(new THREE.ExtrudeGeometry(outline, { depth: 0.14, bevelEnabled: false }), mat(wall)), g, [0, 0, back - 0.07]);
    box(g, [0.14, WALL_H, ROOM_D + 0.14], [side * 2.07, WALL_H / 2, -0.07], wall, 0.004);
    box(g, [ROOM_W, 0.16, 0.05], [0, 0.08, back + 0.09], P.paper, 0.01);
    box(g, [0.05, 0.16, ROOM_D], [side * 1.98, 0.08, 0], P.paper, 0.01);
    // Window frame, bars, sill and the sky behind it
    for (const s of [-1, 1]) {
      box(g, [0.07, wh + 0.14, 0.2], [wx + s * (ww / 2), wy, back], P.paper, 0.015);
      box(g, [ww + 0.14, 0.07, 0.2], [wx, wy + s * (wh / 2), back], P.paper, 0.015);
    }
    box(g, [0.04, wh, 0.06], [wx, wy, back], P.paper, 0.01);
    box(g, [ww, 0.04, 0.06], [wx, wy, back], P.paper, 0.01);
    box(g, [ww + 0.3, 0.06, 0.3], [wx, wy - wh / 2 - 0.05, back + 0.12], P.paper, 0.02);
    const skyGeo = new THREE.PlaneGeometry(ww + 0.5, wh + 0.5, 1, 6);
    skyGeo.setAttribute("color", new THREE.BufferAttribute(new Float32Array(skyGeo.attributes.position!.count * 3), 3));
    const sky = put(new THREE.Mesh(skyGeo, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })), g, [
      wx,
      wy,
      back - 0.35,
    ]);

    // Half a rug, half a round table, half a sofa: they only make sense together
    const half = (r: number, h: number, pos: V3, color: string) => {
      const o = mesh(new THREE.CylinderGeometry(r, r, h, 48, 1, false, side < 0 ? Math.PI : 0, Math.PI), mat(color));
      return put(o, g, pos);
    };
    half(1.25, 0.02, [inner, 0.012, 0.42], P.paper);
    half(1.02, 0.02, [inner, 0.02, 0.42], side < 0 ? P.mumbai : P.toronto);
    half(0.7, 0.02, [inner, 0.028, 0.42], P.paper);
    half(0.36, 0.02, [inner, 0.036, 0.42], P.accent);
    half(0.62, 0.07, [inner, TABLE_Y - 0.035, 0.62], "#e2a56b");
    for (const [a, z] of [
      [0.12, 0.62],
      [0.4, 0.95],
      [0.4, 0.3],
    ] as const)
      cyl(g, 0.03, 0.022, TABLE_Y - 0.07, [X(a), (TABLE_Y - 0.07) / 2, z], P.woodDark);
    const sofa = P.shared;
    box(g, [1.3, 0.3, 0.86], [X(0.65), 0.27, -1.05], sofa, 0.05);
    box(g, [1.3, 0.72, 0.24], [X(0.65), 0.66, -1.4], sofa, 0.06);
    box(g, [1.08, 0.16, 0.74], [X(0.54), 0.48, -0.97], P.sharedLight, 0.06);
    box(g, [0.26, 0.56, 0.9], [X(1.36), 0.42, -1.04], sofa, 0.09);
    cyl(g, 0.03, 0.03, 0.12, [X(1.3), 0.06, -0.7], P.woodDark);

    // The two cushions from the logo. They blink, and lean in once they're neighbours.
    const cushion = put(new THREE.Group(), g, [X(0.42), 0.8, -1.0], side * -0.12);
    const pillow = mesh(new RoundedBoxGeometry(0.54, 0.5, 0.24, 6, 0.12), mat(side < 0 ? P.mumbai : P.toronto, 0.95));
    cushion.add(pillow);
    const eyes = [-0.09, 0.09].map((x) =>
      put(mesh(new THREE.SphereGeometry(0.032, 14, 12), mat(P.ink, 0.3)), cushion, [x, 0.05, 0.118]),
    );

    // Half of the picture above the sofa: one drawing across both rooms
    const uv = new THREE.PlaneGeometry(1, 1.1);
    const u = uv.attributes.uv!;
    for (let i = 0; i < u.count; i++) u.setX(i, u.getX(i) / 2 + (side > 0 ? 0.5 : 0));
    const art = put(new THREE.Mesh(uv, new THREE.MeshStandardMaterial({ map: wallDrawing.texture, roughness: 0.9 })), g, [
      X(0.5),
      1.83,
      back + 0.105,
    ]);
    art.receiveShadow = true;
    box(g, [1.05, 1.22, 0.05], [X(0.525), 1.83, back + 0.075], P.woodDark, 0.012);

    // The can: tin, with a band in the colour of its room, open end facing its owner
    const can = put(new THREE.Group(), g, [X(0.3), TABLE_Y + 0.15, 0.78]);
    const tin = new THREE.MeshStandardMaterial({ color: P.tin, roughness: 0.32, metalness: 0.25, side: THREE.DoubleSide });
    const tube = mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.32, 32, 1, true), tin);
    const base = mesh(new THREE.CylinderGeometry(0.135, 0.135, 0.015, 32), tin);
    base.position.y = side > 0 ? 0.15 : -0.15;
    const band = mesh(new THREE.CylinderGeometry(0.1435, 0.1435, 0.18, 32, 1, true), mat(side < 0 ? P.mumbai : P.toronto, 0.6));
    const rims = [-0.16, 0.16].map((y) => {
      const r = mesh(new THREE.TorusGeometry(0.142, 0.01, 8, 32), tin);
      r.rotation.x = Math.PI / 2;
      r.position.y = y;
      return r;
    });
    can.add(tube, base, band, ...rims);
    can.rotation.z = Math.PI / 2;
    const knot = new THREE.Object3D();
    put(knot, g, [X(0.3 - 0.16), TABLE_Y + 0.15, 0.78]);

    // Light: one key light per room, coloured by its hour, and a lamp for the night
    const key = new THREE.SpotLight("#ffffff", 0, 24, 0.36, 0.7, 0);
    key.position.set(side * -0.6 + (side < 0 ? 2.6 : -1.4), 7.4, 6.4);
    key.target.position.set(0, 0.6, -0.3);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.025;
    key.shadow.radius = 5;
    key.shadow.camera.near = 3;
    key.shadow.camera.far = 16;
    g.add(key, key.target);
    scene.add(g);
    return { g, sky, cushion, can, eyes, art, knot, key, X, wx, back };
  }

  const M = buildRoom(-1);
  const T = buildRoom(1);

  const lampOf = (parent: THREE.Group, x: number, z: number, color: string) => {
    cyl(parent, 0.17, 0.2, 0.05, [x, 0.03, z], P.ink);
    cyl(parent, 0.018, 0.018, 1.5, [x, 0.78, z], P.ink);
    const shade = new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 1,
      roughness: 0.8,
      side: THREE.DoubleSide,
    });
    const s = put(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.27, 0.34, 32, 1, true), shade), parent, [x, 1.55, z]);
    const light = put(new THREE.PointLight("#ffb765", 0, 7, 1.6), parent, [x, 1.5, z + 0.12]);
    return { shade, light, s };
  };

  // Each room holds one thing in the other room's colour: the television here, the suitcase over there.
  // ── Mumbai: television, fan, books, a warm lamp, tea on the table ────────
  const lampM = lampOf(M.g, 0.42, -1.22, P.accent);
  box(M.g, [1.15, 0.5, 0.5], [-1.32, 0.25, -1.1], P.woodDark, 0.03, 0.42);
  box(M.g, [0.5, 0.34, 0.03], [-1.45, 0.27, -0.86], "#8f5a39", 0.01, 0.42);
  const tv = put(new THREE.Group(), M.g, [-1.32, 0.86, -1.1], 0.42);
  box(tv, [0.98, 0.7, 0.42], [0, 0, 0], P.torontoDeep, 0.09);
  box(tv, [0.72, 0.52, 0.04], [-0.09, 0, 0.2], P.ink, 0.05);
  const screen = put(
    new THREE.Mesh(new THREE.PlaneGeometry(0.64, 0.44), new THREE.MeshBasicMaterial({ map: film.texture, toneMapped: false })),
    tv,
    [-0.09, 0, 0.226],
  );
  screen.name = "tv";
  for (const y of [0.16, 0.02]) cyl(tv, 0.04, 0.04, 0.04, [0.38, y, 0.215], P.ink).rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) cyl(tv, 0.008, 0.008, 0.5, [s * 0.12, 0.56, 0], P.ink).rotation.z = -s * 0.42;
  const tvGlow = put(new THREE.PointLight("#ffb27a", 0, 3, 1.8), tv, [0, 0, 0.6]);
  const fan = put(new THREE.Group(), M.g, [-1.5, 0, 0.75], 0.75);
  cyl(fan, 0.2, 0.23, 0.05, [0, 0.03, 0], P.paper);
  cyl(fan, 0.022, 0.022, 0.95, [0, 0.5, 0], P.paper);
  const head = put(new THREE.Group(), fan, [0, 1.05, 0.05]);
  for (const r of [0.31, 0.2, 0.1]) head.add(mesh(new THREE.TorusGeometry(r, 0.008, 8, 40), mat(P.paper)));
  const blades = put(new THREE.Group(), head, [0, 0, -0.04]);
  for (let i = 0; i < 4; i++) {
    const b = mesh(new RoundedBoxGeometry(0.13, 0.25, 0.012, 2, 0.006), mat(P.toronto));
    const a = (i / 4) * Math.PI * 2;
    b.position.set(Math.sin(a) * 0.15, Math.cos(a) * 0.15, 0);
    b.rotation.set(0, 0.5, -a);
    blades.add(b);
  }
  (
    [
      [P.mumbai, 0.44],
      [P.accent, 0.38],
      [P.paper, 0.42],
    ] as const
  ).forEach(([c, w], i) => box(M.g, [w, 0.075, 0.3], [-0.55, 0.04 + i * 0.077, 1.12], c, 0.012, 0.3 - i * 0.25));
  cyl(M.g, 0.055, 0.045, 0.11, [M.X(0.42), TABLE_Y + 0.055, 0.42], P.paper);
  for (let i = 0; i < 9; i++) {
    // Fairy lights round the window
    const x = M.wx - 0.66 + i * 0.165;
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.022, 10, 8),
      new THREE.MeshBasicMaterial({ color: ["#ffd98a", "#ff9d86"][i % 2]! }),
    );
    put(bulb, M.g, [x, 2.38 - Math.sin((i / 8) * Math.PI) * 0.12, -1.42]);
  }

  // ── Toronto: bookcase and pin board, plant, suitcase, radiator, snow ─────
  const shelfX = 1.3;
  box(T.g, [1.24, 0.06, 0.36], [shelfX, 0.86, -1.38], P.wood, 0.01);
  box(T.g, [1.24, 0.06, 0.36], [shelfX, 0.05, -1.38], P.wood, 0.01);
  box(T.g, [1.24, 0.05, 0.36], [shelfX, 0.45, -1.38], P.wood, 0.01);
  for (const x of [-0.6, 0.6]) box(T.g, [0.05, 0.86, 0.36], [shelfX + x, 0.45, -1.38], P.wood, 0.01);
  const spines = [P.mumbai, P.paper, P.torontoDeep, P.accent, P.mumbaiDeep, P.toronto, P.wood, P.torontoDeep];
  for (const row of [0.08, 0.475])
    for (let i = 0, x = -0.53; x < 0.44; i++) {
      const w = 0.055 + ((i * 37) % 5) * 0.012;
      const h = 0.23 + ((i * 53) % 4) * 0.025;
      if (!(row < 0.2 && x > 0.05 && x < 0.3))
        box(T.g, [w, h, 0.22], [shelfX + x + w / 2, row + h / 2, -1.36], spines[(i * 3 + (row > 0.2 ? 2 : 0)) % 8]!, 0.008);
      x += w + 0.006;
    }
  box(T.g, [1.3, 0.94, 0.05], [shelfX, 1.78, -1.575], P.wood, 0.02);
  box(T.g, [1.2, 0.84, 0.05], [shelfX, 1.78, -1.56], "#d9a066", 0.01);
  const pinned = (w: number, h: number, x: number, y: number, tilt: number, paint: (c: CanvasRenderingContext2D) => void) => {
    const p = picture(T.g, w, h, [shelfX + x, y, -1.528], surface(Math.round(w * 900), Math.round(h * 900), paint).texture);
    p.rotation.z = tilt;
    put(mesh(new THREE.SphereGeometry(0.018, 12, 10), mat(P.mumbai, 0.4)), T.g, [shelfX + x, y + h / 2 - 0.03, -1.512]);
  };
  pinned(0.4, 0.52, -0.34, 1.77, 0.03, drawList);
  pinned(0.3, 0.34, 0.36, 1.92, -0.06, (c) => drawPhoto(c, "sea"));
  pinned(0.26, 0.3, 0.42, 1.55, 0.08, (c) => drawPhoto(c, "snow"));
  const noteHome = new THREE.Object3D();
  put(noteHome, T.g, [shelfX + 0.04, 1.62, -1.5]);
  cyl(T.g, 0.17, 0.13, 0.28, [-0.5, 0.14, -1.2], P.paper);
  for (let i = 0; i < 11; i++) {
    const leaf = mesh(new THREE.SphereGeometry(0.2, 14, 10), mat(i % 2 ? P.plant : P.plantLight));
    leaf.scale.set(0.42, 1.25, 0.12);
    const a = i * 2.4;
    const lean = 0.3 + (i % 3) * 0.25;
    leaf.position.set(-0.5 + Math.sin(a) * lean * 0.34, 0.55 + (i % 4) * 0.13, -1.2 + Math.cos(a) * lean * 0.3);
    leaf.rotation.set(Math.cos(a) * lean, a, -Math.sin(a) * lean);
    T.g.add(leaf);
  }
  for (let i = 0; i < 7; i++) box(T.g, [0.1, 0.5, 0.1], [T.wx - 0.36 + i * 0.12, 0.42, -1.45], P.paper, 0.04);
  const bag = put(new THREE.Group(), T.g, [1.05, 0.42, 0.85], -0.45);
  box(bag, [0.78, 0.58, 0.28], [0, -0.05, 0], P.mumbai, 0.07);
  for (const x of [-0.24, 0.24]) box(bag, [0.06, 0.6, 0.3], [x, -0.05, 0], P.woodDark, 0.015);
  const handle = mesh(new THREE.TorusGeometry(0.1, 0.018, 10, 24, Math.PI), mat(P.woodDark));
  put(handle, bag, [0, 0.24, 0]);
  for (const x of [-0.28, 0.28]) cyl(bag, 0.05, 0.05, 0.06, [x, -0.37, 0], P.ink).rotation.x = Math.PI / 2;
  // Door on the outer wall, with the only two keys beside it
  box(T.g, [0.06, 2.1, 1.0], [1.985, 1.05, 0.72], P.paper, 0.02);
  box(T.g, [0.06, 1.98, 0.86], [1.965, 1.0, 0.72], P.door, 0.02);
  for (const y of [0.55, 1.42]) box(T.g, [0.03, 0.66, 0.6], [1.935, y, 0.72], P.doorPanel, 0.02);
  put(mesh(new THREE.SphereGeometry(0.045, 16, 12), mat(P.accent, 0.3)), T.g, [1.9, 0.98, 0.4]);
  box(T.g, [0.05, 0.14, 0.86], [1.975, 1.78, -0.4], P.wood, 0.02);
  const keys = (
    [
      [P.mumbai, -0.6],
      [P.toronto, -0.2],
    ] as const
  ).map(([tag, z]) => {
    const k = put(new THREE.Group(), T.g, [1.91, 1.74, z], -Math.PI / 2);
    const brass = new THREE.MeshStandardMaterial({ color: "#e8b13c", roughness: 0.3, metalness: 0.3 });
    const bow = mesh(new THREE.TorusGeometry(0.075, 0.02, 10, 28), brass);
    bow.position.y = -0.08;
    const shaft = mesh(new RoundedBoxGeometry(0.032, 0.3, 0.02, 2, 0.008), brass);
    shaft.position.y = -0.3;
    k.add(bow, shaft);
    for (const [y, w] of [
      [-0.42, 0.075],
      [-0.36, 0.055],
    ] as const) {
      const tooth = mesh(new RoundedBoxGeometry(w, 0.03, 0.02, 2, 0.006), brass);
      tooth.position.set(w / 2, y, 0);
      k.add(tooth);
    }
    const label = mesh(new RoundedBoxGeometry(0.11, 0.17, 0.016, 2, 0.008), mat(tag));
    label.position.set(-0.1, -0.24, 0.025);
    label.rotation.z = -0.25;
    k.add(label);
    return k;
  });
  const flakes = new THREE.BufferGeometry();
  const FLAKES = 60;
  const flakePos = new Float32Array(FLAKES * 3);
  for (let i = 0; i < FLAKES; i++)
    flakePos.set(
      [(((i * 7919) % 100) / 100 - 0.5) * 1.2, (((i * 6857) % 100) / 100 - 0.5) * 1.3, (((i * 4421) % 100) / 100) * 0.2],
      i * 3,
    );
  flakes.setAttribute("position", new THREE.BufferAttribute(flakePos, 3));
  const snow = put(
    new THREE.Points(flakes, new THREE.PointsMaterial({ color: "#ffffff", size: 0.035, transparent: true, opacity: 0.95 })),
    T.g,
    [T.wx, 1.62, T.back - 0.32],
  );

  // ── Between the rooms: sea and a boat ───────────────────────────────
  const between = new THREE.Group();
  scene.add(between);
  const seaGeo = new THREE.PlaneGeometry(90, 44, 70, 34);
  seaGeo.rotateX(-Math.PI / 2);
  const seaBase = Float32Array.from(seaGeo.attributes.position!.array);
  const sea = new THREE.Mesh(seaGeo, new THREE.MeshStandardMaterial({ color: P.sea, flatShading: true, roughness: 0.55 }));
  sea.position.set(0, -3.2, -6);
  between.add(sea);
  const boat = put(new THREE.Group(), between, [2.6, -2.9, -2.4], 0.3);
  box(boat, [1.3, 0.3, 0.46], [0, 0.1, 0], P.mumbai, 0.12);
  cyl(boat, 0.02, 0.02, 1.3, [0, 0.8, 0], P.woodDark);
  const sailShape = new THREE.Shape([new THREE.Vector2(0.05, 0), new THREE.Vector2(0.7, 0), new THREE.Vector2(0.05, 1.1)]);
  put(
    mesh(new THREE.ShapeGeometry(sailShape), new THREE.MeshStandardMaterial({ color: P.paper, side: THREE.DoubleSide })),
    boat,
    [0, 0.35, 0],
  );
  const moonlight = new THREE.DirectionalLight("#ffffff", 0);
  moonlight.position.set(-3, 5, 9);
  const hemi = new THREE.HemisphereLight("#fff1de", "#4d6a62", 0.9);
  scene.add(moonlight, hemi);

  // ── The string and the note that travels along it ────────────────────────
  const string = new THREE.Mesh(
    new THREE.BufferGeometry(),
    new THREE.MeshStandardMaterial({ color: "#fff0c9", roughness: 0.9, emissive: "#8a6a2a", emissiveIntensity: 0.5 }),
  );
  string.castShadow = true;
  scene.add(string);
  const note = new THREE.Group();
  const noteFace = picture(note, 0.46, 0.32, [0, -0.19, 0.008], surface(460, 320, drawNote).texture);
  noteFace.castShadow = true;
  // Between the rooms there's little light, and the note has to stay readable.
  const faceMat = noteFace.material as THREE.MeshStandardMaterial;
  faceMat.emissiveMap = faceMat.map;
  faceMat.emissive.set("#ffffff");
  faceMat.emissiveIntensity = 0.45;
  box(note, [0.46, 0.32, 0.01], [0, -0.19, 0], P.paper, 0.004);
  box(note, [0.045, 0.13, 0.05], [0, -0.03, 0], P.wood, 0.01);
  for (const part of note.children) part.position.z += 0.035;
  scene.add(note);

  // ── State ────────────────────────────────────────────────────────────────
  let target = 0;
  let current = 0;
  let hours: [number, number] = [...STORY_HOURS];
  const shown: [number, number] = [...STORY_HOURS];
  let vibration = 0;
  let portrait = false;
  let aspect = 1;
  /** Above 1 on short phones, where the words take up more of the screen. */
  let squeeze = 1;
  let started = 0;
  const toolAt = at("hours");
  const backdrop = new THREE.Color();
  const tmpA = new THREE.Color();
  const tmpB = new THREE.Color();
  const v = () => new THREE.Vector3();
  const [ka, kb, eye, look, eyeB, lookB, home] = [v(), v(), v(), v(), v(), v(), v()];

  function lightRoom(room: typeof M, hour: number, lamp: typeof lampM | null) {
    const s = skyAt(hour);
    const day = clamp01(Math.sin(((hour - 5.5) / 13.5) * Math.PI) * 1.35) * (hour > 5.5 && hour < 19 ? 1 : 0);
    const colors = room.sky.geometry.attributes.color as THREE.BufferAttribute;
    const top = tmpA.set(s.mid);
    const low = tmpB.set(s.low);
    const c = new THREE.Color();
    for (let i = 0; i < colors.count; i++) {
      c.copy(top).lerp(low, Math.floor(i / 2) / 6);
      colors.setXYZ(i, c.r, c.g, c.b);
    }
    colors.needsUpdate = true;
    room.key.intensity = mix(0.85, 3.5, day);
    room.key.color.set("#93a9f2").lerp(tmpA.set("#fff0d6"), day);
    if (lamp) {
      const on = 1 - smooth(0.05, 0.5, day);
      lamp.light.intensity = 9 * on;
      lamp.shade.emissiveIntensity = mix(0.05, 1.15, on);
    }
  }
  const lampT = lampOf(T.g, 0.42, -1.22, "#ffd9a0");

  /** Everything that depends on where we are in the story. */
  function layout(p: number) {
    const i = Math.min(CHAPTERS.length - 1, Math.floor(p));
    const a = CHAPTERS[i]!;
    const b = CHAPTERS[Math.min(CHAPTERS.length - 1, i + 1)]!;
    const t = smooth(0.12, 0.88, p - i);

    const gap = portrait ? mix(a.phoneGap ?? a.gap, b.phoneGap ?? b.gap, t) : mix(a.gap, b.gap, t);
    const joined = 1 - clamp01(gap / 1.3);
    if (portrait) {
      // Phones: one above the other, then side by side.
      M.g.position.set(-2 * joined - gap * 0.12, -gap * 1.45, 0);
      T.g.position.set(2 * joined + gap * 0.12, gap * 1.45, 0);
    } else {
      M.g.position.set(-(2 + gap), 0, 0);
      T.g.position.set(2 + gap, 0, 0);
    }
    M.g.updateMatrixWorld();
    T.g.updateMatrixWorld();
    M.cushion.rotation.z = -0.16 * joined;
    T.cushion.rotation.z = 0.16 * joined;
    M.cushion.position.x = M.X(mix(0.84, 0.3, joined));
    T.cushion.position.x = T.X(mix(0.84, 0.3, joined));

    const away = smooth(3, 9, gap);
    between.visible = away > 0.01;
    between.position.y = portrait ? -9 : mix(-6, 0, away);
    moonlight.intensity = mix(0.75, 1.9, away);

    // The tin-can phone is the opening's subject, so it starts out larger than life.
    const canSize = 1 + 0.4 * (1 - smooth(0, 1, p));
    for (const r of [M, T]) {
      r.can.scale.setScalar(canSize);
      r.can.position.y = r.knot.position.y = TABLE_Y + 0.15 * canSize;
      r.knot.position.x = r.can.position.x + (r === M ? 0.16 : -0.16) * canSize;
      r.knot.updateMatrixWorld();
    }

    // The note rides the string, then ends up on the pin board.
    M.knot.getWorldPosition(ka);
    T.knot.getWorldPosition(kb);
    const ride = mix(a.note, b.note, t);
    const along = clamp01(ride);
    pointOnString(along, eye);
    T.g.localToWorld(home.copy(noteHome.position));
    const pinnedT = clamp01(ride - 1);
    note.position.copy(eye).lerp(home, pinnedT);
    note.position.y += Math.sin(pinnedT * Math.PI) * 0.5;
    const size = mix(mix(1.75, 2.1, away), 0.95, pinnedT);
    note.scale.setScalar(size);

    pose(a, eye, look);
    pose(b, eyeB, lookB);
    eye.lerp(eyeB, t);
    look.lerp(lookB, t);
    camera.position.copy(eye);
    camera.lookAt(look);
    const pa = portrait ? a.phone : a.wide;
    const pb = portrait ? b.phone : b.wide;
    const w = renderer.domElement.width;
    const h = renderer.domElement.height;
    camera.setViewOffset(w, h, -mix(pa.shift[0], pb.shift[0], t) * w, -mix(pa.shift[1], pb.shift[1], t) * squeeze * h, w, h);

    backdrop.set(a.backdrop).lerp(tmpA.set(b.backdrop), t);
    scene.background = backdrop;
    return { away, joined };
  }

  function pointOnString(u: number, out: THREE.Vector3) {
    out.lerpVectors(ka, kb, u);
    const d = ka.distanceTo(kb);
    const sag = d < 1 ? 0.02 : Math.min(1.5, 0.12 + d * 0.055);
    out.y -= sag * 4 * u * (1 - u);
    if (d < 1) out.z += Math.sin(u * Math.PI) * 0.22;
    return out;
  }

  /** Where the camera stands for a chapter. `room` poses follow a moving room, `note` follows the note. */
  function pose(c: (typeof CHAPTERS)[number], outEye: THREE.Vector3, outLook: THREE.Vector3) {
    const shot = portrait ? c.phone : c.wide;
    const origin = shot.follow === "note" ? note.position : shot.follow === "toronto" ? T.g.position : null;
    outLook.set(...shot.look);
    outEye.set(...shot.eye);
    // Shots are framed for 16:10 (or a tall phone); step back when the window is narrower than that.
    const framed = portrait ? 0.5 : 1.55;
    if (aspect < framed)
      outEye
        .sub(outLook)
        .multiplyScalar(framed / aspect)
        .add(outLook);
    if (squeeze > 1) outEye.sub(outLook).multiplyScalar(squeeze).add(outLook);
    if (origin) {
      outLook.add(origin);
      outEye.add(origin);
    }
  }

  let lastString: THREE.BufferGeometry | null = null;
  function drawString(time: number) {
    const pts: THREE.Vector3[] = [];
    const n = 48;
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      const q = pointOnString(u, v());
      q.y += Math.sin(u * Math.PI * 5) * Math.sin(time * 46) * vibration * 0.09 * Math.sin(u * Math.PI);
      pts.push(q);
    }
    lastString?.dispose();
    lastString = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 96, 0.011 + 0.012 * smooth(2, 9, ka.distanceTo(kb)), 6);
    string.geometry = lastString;
  }

  let lastBackdrop = "";
  let raf = 0;
  let running = false;
  let last = 0;
  function frame(ms: number) {
    raf = 0;
    const time = ms / 1000;
    const dt = Math.min(0.05, last ? time - last : 0.016);
    last = time;
    started ||= time;
    current = opts.still ? Math.round(target) : mix(current, target, 1 - Math.exp(-dt * 7));
    if (Math.abs(current - target) < 0.0004) current = target;
    vibration *= Math.exp(-dt * 2.4);

    const tool = 1 - smooth(0.25, 0.7, Math.abs(current - toolAt));
    [0, 1].forEach((i) => {
      const from = STORY_HOURS[i]!;
      const to = hours[i]!;
      // Go the short way round midnight.
      const delta = ((((to - from) % 24) + 36) % 24) - 12;
      const goal = (((from + delta * tool) % 24) + 24) % 24;
      const step = ((((goal - shown[i]!) % 24) + 36) % 24) - 12;
      shown[i] = (shown[i]! + step * (opts.still ? 1 : 1 - Math.exp(-dt * 9)) + 24) % 24;
    });
    lightRoom(M, shown[0], lampM);
    lightRoom(T, shown[1], lampT);

    const { away } = layout(current);
    drawString(time);
    tvGlow.intensity = 1.6;

    if (!opts.still) {
      blades.rotation.z = time * 9;
      head.rotation.y = Math.sin(time * 0.6) * 0.35;
      const blink = Math.sin(time * 1.7) > 0.985 || Math.sin(time * 0.9 + 1) > 0.994 ? 0.12 : 1;
      for (const e of [...M.eyes, ...T.eyes]) e.scale.y = blink;
      note.rotation.z = Math.sin(time * 1.9) * 0.1 * (0.4 + away);
      note.rotation.y = Math.sin(time * 1.3) * 0.16 * away;
      keys.forEach((k, i) => (k.rotation.z = Math.sin(time * 1.4 + i) * 0.05));
      const fp = flakes.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < FLAKES; i++) {
        const y = fp.getY(i) - dt * (0.12 + (i % 5) * 0.03);
        fp.setY(i, y < -0.65 ? 0.65 : y);
      }
      fp.needsUpdate = true;
      snow.position.x = T.wx + Math.sin(time * 0.5) * 0.05;
      if (between.visible) {
        boat.rotation.z = Math.sin(time * 1.1) * 0.05;
        boat.position.y = -2.95 + Math.sin(time * 1.4) * 0.06;
      }
    }
    if (between.visible) {
      const sp = seaGeo.attributes.position as THREE.BufferAttribute;
      const wt = opts.still ? 0 : time;
      for (let i = 0; i < sp.count; i++) {
        const x = seaBase[i * 3]!;
        const z = seaBase[i * 3 + 2]!;
        sp.setY(i, Math.sin(x * 0.9 + wt * 0.9) * 0.13 + Math.sin(z * 1.3 + x * 0.4 + wt * 0.7) * 0.13);
      }
      sp.needsUpdate = true;
    }

    renderer.render(scene, camera);
    const b = `#${backdrop.getHexString()}`;
    if (b !== lastBackdrop) {
      // The components are linear light, so this is relative luminance; 0.18 is where dark text starts to win.
      const light = 0.2126 * backdrop.r + 0.7152 * backdrop.g + 0.0722 * backdrop.b > 0.18;
      opts.onBackdrop((lastBackdrop = b), light);
    }
    const settled = opts.still && current === target;
    if (running && !settled) raf = requestAnimationFrame(frame);
  }
  const wake = () => {
    if (running && !raf) raf = requestAnimationFrame(frame);
  };

  // ── Size, visibility, drawing on the picture ─────────────────────────────
  const resize = () => {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    aspect = w / h;
    portrait = aspect < 0.8;
    squeeze = portrait && h < 780 ? 1 + Math.min(0.35, (780 - h) / 440) : 1;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, portrait ? 2 : 1.75));
    renderer.setSize(w, h, false);
    camera.aspect = aspect;
    camera.fov = portrait ? 38 : 30;
    camera.updateProjectionMatrix();
    wake();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  let onScreen = true;
  const setRunning = () => {
    running = onScreen && document.visibilityState === "visible";
    if (running) {
      last = 0;
      wake();
    }
  };
  const io = new IntersectionObserver(([e]) => {
    onScreen = e!.isIntersecting;
    setRunning();
  });
  io.observe(canvas);
  document.addEventListener("visibilitychange", setRunning);

  const ray = new THREE.Raycaster();
  const uvAt = (e: { clientX: number; clientY: number }) => {
    const r = canvas.getBoundingClientRect();
    ray.setFromCamera(
      new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2),
      camera,
    );
    return ray.intersectObjects([M.art, T.art])[0]?.uv ?? null;
  };
  let pressed = false;
  let pen: THREE.Vector2 | null = null;
  let drew = () => {};
  const drawing = () => Math.abs(current - at("draw")) < 0.45;
  const down = (e: PointerEvent) => {
    if (!drawing()) return;
    pressed = true;
    pen = uvAt(e)?.clone() ?? null;
  };
  const moveTo = (e: PointerEvent) => {
    const on = drawing();
    canvas.style.cursor = on && (pen || uvAt(e)) ? "crosshair" : "";
    if (!pressed || !on) return;
    // The line lifts at the edge of the paper and picks up again when the pointer comes back.
    const q = uvAt(e)?.clone() ?? null;
    if (!q || !pen) {
      pen = q;
      return;
    }
    const { ctx, canvas: k, texture } = wallDrawing;
    ctx.strokeStyle = P.torontoDeep;
    ctx.lineWidth = 13;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(pen.x * k.width, (1 - pen.y) * k.height);
    ctx.lineTo(q.x * k.width, (1 - q.y) * k.height);
    ctx.stroke();
    texture.needsUpdate = true;
    pen.copy(q);
    drew();
    wake();
  };
  const up = () => {
    pressed = false;
    pen = null;
  };
  // A finger on the picture draws; anywhere else it scrolls the page as usual.
  const touch = (e: TouchEvent) => {
    const t = e.touches[0];
    if (t && e.touches.length === 1 && drawing() && uvAt(t)) e.preventDefault();
  };
  canvas.addEventListener("touchstart", touch, { passive: false });
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", moveTo);
  window.addEventListener("pointerup", up);
  window.addEventListener("pointercancel", up);
  resize();
  setRunning();

  return {
    setProgress(chapter) {
      target = Math.min(CHAPTERS.length - 1, Math.max(0, chapter));
      if (!started) current = target;
      wake();
    },
    setHours(m, t) {
      hours = [m, t];
      wake();
    },
    setFilm(seconds) {
      drawFilm(film.ctx, seconds);
      film.texture.needsUpdate = true;
      wake();
    },
    pluck() {
      vibration = 1;
      wake();
    },
    clearDrawing() {
      drawHeart(wallDrawing.ctx);
      wallDrawing.texture.needsUpdate = true;
      wake();
    },
    onDraw(fn) {
      drew = fn;
    },
    dispose() {
      running = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", setRunning);
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", moveTo);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      canvas.removeEventListener("touchstart", touch);
      scene.traverse((o) => {
        if (!(o instanceof THREE.Mesh || o instanceof THREE.Points)) return;
        o.geometry.dispose();
        for (const m of [o.material].flat() as THREE.MeshStandardMaterial[]) {
          m.map?.dispose();
          m.dispose();
        }
      });
      renderer.dispose();
    },
  };
}

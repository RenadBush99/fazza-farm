/**
 * The master plan of the garden: where paths, water and planting spots are.
 * Pure maths with no rendering dependency, because the server uses the same
 * plan to decide where a gifted tree goes.
 *
 * Units are metres. +Z is south (towards the visitor), +X is east.
 */
import { between, createRng, fbm, noise2 } from "./random";

export type Point = { x: number; z: number };

export const PLAZA_RADIUS = 3.7;
export const POND = { x: 9, z: -3.4, radius: 4.1 };
export const WATER_LEVEL = -0.22;
export const ARCADE = { x: 0, z: -18.6, width: 11, depth: 0.95, height: 3.9 };
export const WELL = { x: -9.2, z: 5.4 };
/** Radius of the cultivated lawn. Beyond it the oasis turns to sand and wild palms. */
export const LAWN_RADIUS = 38;
export const GARDEN_LIMIT = 58;

const smoothstep = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/* ------------------------------------------------------------------ paths */

type Path = { half: number; points: Point[] };

function spline(control: [number, number][], closed: boolean, step = 0.45): Point[] {
  const out: Point[] = [];
  const n = control.length;
  const at = (i: number) =>
    closed ? control[(i + n) % n] : control[Math.min(n - 1, Math.max(0, i))];
  const segments = closed ? n : n - 1;
  for (let i = 0; i < segments; i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const count = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step));
    for (let k = 0; k < count; k++) {
      const t = k / count;
      const t2 = t * t;
      const t3 = t2 * t;
      const c = (axis: 0 | 1) =>
        0.5 *
        (2 * p1[axis] +
          (p2[axis] - p0[axis]) * t +
          (2 * p0[axis] - 5 * p1[axis] + 4 * p2[axis] - p3[axis]) * t2 +
          (3 * p1[axis] - p0[axis] - 3 * p2[axis] + p3[axis]) * t3);
      out.push({ x: c(0), z: c(1) });
    }
  }
  if (!closed) out.push({ x: control[n - 1][0], z: control[n - 1][1] });
  return out;
}

const ringControl: [number, number][] = Array.from({ length: 18 }, (_, i) => {
  const a = (i / 18) * Math.PI * 2;
  const r = 15.4 + Math.sin(a * 3 + 0.6) * 0.8 + Math.cos(a * 2) * 0.5;
  return [Math.cos(a) * r, Math.sin(a) * r];
});

export const PATHS: Path[] = [
  { half: 1.3, points: spline([[0, 3], [0.5, 8], [-0.5, 14], [0.7, 21], [0, 29], [1.6, 40], [0, 56]], false) },
  { half: 1.15, points: spline([[0, -3], [-0.3, -8], [0, -14], [0, -21], [1.5, -30], [-1, -48]], false) },
  { half: 1.0, points: spline([[-3, 0], [-7.5, 1], [-13, -1], [-20, 1.2], [-28, -1], [-46, 2]], false) },
  { half: 1.0, points: spline(ringControl, true) },
];

function rawPathDistance(x: number, z: number): number {
  let best = 99;
  for (const path of PATHS) {
    for (const p of path.points) {
      const dx = p.x - x;
      const dz = p.z - z;
      const d = Math.sqrt(dx * dx + dz * dz) - path.half;
      if (d < best) best = d;
    }
  }
  return Math.min(best, Math.hypot(x, z) - PLAZA_RADIUS);
}

// Baked once and sampled bilinearly; grass and terrain query this constantly.
const FIELD_SIZE = 257;
const FIELD_HALF = 64;
let field: Float32Array | null = null;

/** Signed distance to the nearest path edge; negative means standing on a path. */
export function pathDistance(x: number, z: number): number {
  if (!field) {
    field = new Float32Array(FIELD_SIZE * FIELD_SIZE);
    for (let j = 0; j < FIELD_SIZE; j++)
      for (let i = 0; i < FIELD_SIZE; i++)
        field[j * FIELD_SIZE + i] = rawPathDistance(
          (i / (FIELD_SIZE - 1)) * 2 * FIELD_HALF - FIELD_HALF,
          (j / (FIELD_SIZE - 1)) * 2 * FIELD_HALF - FIELD_HALF,
        );
  }
  const u = Math.min(FIELD_SIZE - 1.001, Math.max(0, ((x + FIELD_HALF) / (2 * FIELD_HALF)) * (FIELD_SIZE - 1)));
  const v = Math.min(FIELD_SIZE - 1.001, Math.max(0, ((z + FIELD_HALF) / (2 * FIELD_HALF)) * (FIELD_SIZE - 1)));
  const i = Math.floor(u);
  const j = Math.floor(v);
  const a = field[j * FIELD_SIZE + i];
  const b = field[j * FIELD_SIZE + i + 1];
  const c = field[(j + 1) * FIELD_SIZE + i];
  const d = field[(j + 1) * FIELD_SIZE + i + 1];
  return lerp(lerp(a, b, u - i), lerp(c, d, u - i), v - j);
}

/* ------------------------------------------------------------------ water */

export function pondRadiusAt(angle: number): number {
  return POND.radius * (1 + 0.13 * Math.sin(angle * 2 + 0.8) + 0.08 * Math.sin(angle * 3 - 1.1));
}

/** Signed distance to the pond shore; negative means in the water. */
export function pondDistance(x: number, z: number): number {
  const dx = x - POND.x;
  const dz = z - POND.z;
  return Math.hypot(dx, dz) - pondRadiusAt(Math.atan2(dz, dx));
}

/** The falaj: a straight stone channel carrying water from the fountain to the pond. */
export const FALAJ = { from: { x: 2.5, z: -0.95 }, to: { x: 5.6, z: -2.1 }, half: 0.42 };

export function falajDistance(x: number, z: number): number {
  const { from, to, half } = FALAJ;
  const vx = to.x - from.x;
  const vz = to.z - from.z;
  const t = Math.min(1, Math.max(0, ((x - from.x) * vx + (z - from.z) * vz) / (vx * vx + vz * vz)));
  return Math.hypot(x - from.x - vx * t, z - from.z - vz * t) - half;
}

/* ---------------------------------------------------------------- terrain */

export function heightAt(x: number, z: number): number {
  const r = Math.hypot(x, z);
  const rolling = (fbm(x * 0.055 + 3.1, z * 0.055 + 8.2, 3) - 0.46) * 2.6;
  const settle = smoothstep(4, 15, r);
  const path = pathDistance(x, z);
  let y = rolling * settle * lerp(0.55, 1, smoothstep(0, 5, path));
  y += (noise2(x * 0.45, z * 0.45) - 0.5) * 0.12 * settle;
  y -= 0.07 * (1 - smoothstep(-0.35, 0.3, path)) * settle;
  const pond = pondDistance(x, z);
  if (pond < 3) {
    const flat = smoothstep(3, 0.4, pond);
    y = lerp(y, 0.02, flat);
    y -= smoothstep(0.35, -1.8, pond) * 1.15;
  }
  const arcade = Math.max(Math.abs(x - ARCADE.x) - ARCADE.width / 2, Math.abs(z - ARCADE.z) - 1.2);
  y = lerp(0.05, y, smoothstep(0, 2.5, arcade));
  // Dunes rise gently around the oasis and cradle it.
  y += smoothstep(44, 100, r) * (3 + 8 * fbm(x * 0.02 + 40, z * 0.02 - 12, 3));
  return y;
}

/** 0 on bare ground, 1 where the lawn is lush. */
export function lushness(x: number, z: number): number {
  const r = Math.hypot(x, z) + (fbm(x * 0.09, z * 0.09, 3) - 0.5) * 16;
  return 1 - smoothstep(LAWN_RADIUS - 5, LAWN_RADIUS + 11, r);
}

/* --------------------------------------------------------- planting spots */

export type Spot = Point & { id: number };

/** Places kept clear of trees: seating, the well, the welcome sign, the arcade. */
export const BENCHES: (Point & { angle: number })[] = [
  { x: 3.6, z: 11.6, angle: -1.75 },
  { x: -5.6, z: -5.6, angle: 0.78 },
  { x: 11.2, z: 3.1, angle: -2.75 },
  { x: -17.6, z: 6.6, angle: 1.95 },
  { x: 7.4, z: -17.7, angle: -0.4 },
];
export const SIGN = { x: -3.5, z: 14.6, angle: 0.4 };

const KEEP_OUT: (Point & { r: number })[] = [
  ...BENCHES.map((b) => ({ x: b.x, z: b.z, r: 2.1 })),
  { ...WELL, r: 2.6 },
  { x: SIGN.x, z: SIGN.z, r: 2.6 },
  // An open clearing by the entrance, so the first look into the garden is never blocked
  { x: -1, z: 19.5, r: 4 },
  { x: 5.2, z: 20.5, r: 4.6 },
  { x: 5.4, z: 26.5, r: 4.4 },
  { x: 0, z: 27, r: 4.5 },
  { x: 5.2, z: 14.2, r: 2.6 },
  { x: -3.3, z: -2.9, r: 1.8 },
  { x: 2.4, z: -3.8, r: 1.8 },
];

/** The visitor's line of sight from the entrance to the fountain stays open on every farm. */
function blocksWelcomeView(x: number, z: number): boolean {
  if (z < 5) return false;
  const line = 6.2 * ((z - 1) / 27.5);
  return x > line - 2.9 && x < line + 2.9;
}

export const MIN_TREE_GAP = 3.1;
let spots: Spot[] | null = null;

/** Every place a tree may grow, ordered from the heart of the garden outwards. */
export function plantingSpots(): Spot[] {
  if (spots) return spots;
  const rng = createRng(1447);
  const chosen: (Point & { rank: number })[] = [];
  for (let attempt = 0; attempt < 14000; attempt++) {
    const r = Math.sqrt(between(rng, 5.6 ** 2, GARDEN_LIMIT ** 2));
    const a = rng() * Math.PI * 2;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const gap = r < 30 ? 3.9 : 4.5;
    if (pathDistance(x, z) < 1.35 || pondDistance(x, z) < 1.7 || falajDistance(x, z) < 1.5) continue;
    if (Math.abs(x - ARCADE.x) < ARCADE.width / 2 + 1.6 && Math.abs(z - ARCADE.z) < 2.6) continue;
    if (blocksWelcomeView(x, z)) continue;
    if (KEEP_OUT.some((k) => Math.hypot(k.x - x, k.z - z) < k.r)) continue;
    if (chosen.some((c) => Math.hypot(c.x - x, c.z - z) < gap)) continue;
    chosen.push({ x: +x.toFixed(2), z: +z.toFixed(2), rank: r + rng() * 9 });
  }
  chosen.sort((a, b) => a.rank - b.rank);
  spots = chosen.map(({ x, z }, id) => ({ id, x, z }));
  return spots;
}

/**
 * Pick a free spot. `preferred` is honoured when still free, so the tree lands
 * where the visitor previewed it.
 */
export function chooseSpot(taken: Point[], preferred?: number | null, random: () => number = Math.random): Spot | null {
  const free = plantingSpots().filter(
    (s) => !taken.some((t) => Math.hypot(t.x - s.x, t.z - s.z) < MIN_TREE_GAP),
  );
  if (free.length === 0) return null;
  const wanted = preferred == null ? undefined : free.find((s) => s.id === preferred);
  return wanted ?? free[Math.floor(random() * Math.min(5, free.length))];
}

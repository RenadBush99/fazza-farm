/** Everything built by hand in the garden: stone, clay, palm wood and lantern light. */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { ARCADE, BENCHES, FALAJ, heightAt, PATHS, pathDistance, PLAZA_RADIUS, POND, pondRadiusAt, SIGN, WELL } from "./plan";
import { between, createRng, noise2 } from "./random";
import { color, mix, Sculptor } from "./sculptor";

const V = THREE.Vector3;
const LIME = [color("#d9c39a"), color("#c7ab7d"), color("#e6d6b4")];
const WOOD = [color("#8a6440"), color("#6f4d30"), color("#a37b50")];
const CLAY = [color("#b9774a"), color("#8f5634")];
const GLOW = color("#ffcf7a");

const at = (x: number, y: number, z: number, ry = 0, rx = 0, rz = 0, s: [number, number, number] = [1, 1, 1]) =>
  new THREE.Matrix4().compose(new V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, "YXZ")), new V(...s));

const block = (w: number, h: number, d: number, r = 0.03) => new RoundedBoxGeometry(w, h, d, 1, Math.min(r, w / 2.01, h / 2.01, d / 2.01));

/** Weathered stone: mottled, darker towards the ground. */
const weathered = (base: THREE.Color, low: THREE.Color, foot = 0, reach = 0.9) => (p: THREE.Vector3) => {
  const m = noise2(p.x * 2.3 + p.z * 1.7, p.y * 2.9 + p.z);
  const c = mix(base, low, m * 0.55);
  return c.multiplyScalar(0.72 + 0.28 * Math.min(1, Math.max(0, (p.y - foot) / reach)));
};

function lathe(profile: [number, number][], segments: number) {
  return new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), segments);
}

export function buildFurniture(): THREE.BufferGeometry {
  const s = new Sculptor();
  const rng = createRng(77);

  /* Plaza: rings of hand-cut pavers around the fountain */
  for (let ring = 0; ring < 5; ring++) {
    const r = 1.85 + ring * 0.42;
    const n = Math.round((Math.PI * 2 * r) / 0.56);
    for (let i = 0; i < n; i++) {
      const a = ((i + (ring % 2) * 0.5) / n) * Math.PI * 2;
      const c = mix(LIME[Math.floor(rng() * 3)], ring % 2 ? color("#b08d5e") : LIME[2], 0.35).multiplyScalar(between(rng, 0.84, 1.03));
      s.add(block(0.37, 0.1, ((Math.PI * 2 * r) / n) * 0.93, 0.025), at(Math.cos(a) * r, heightAt(0, 0) + 0.012 + rng() * 0.014, Math.sin(a) * r, -a), c);
    }
  }

  /* Flagstones wandering along the paths */
  const laid: { x: number; z: number; r: number }[] = [];
  for (const path of PATHS) {
    for (let i = 0; i < path.points.length; i++) {
      const p = path.points[i];
      if (Math.hypot(p.x, p.z) > 34) continue;
      for (let k = 0; k < 6; k++) {
        const x = p.x + between(rng, -1, 1) * path.half * 0.86;
        const z = p.z + between(rng, -1, 1) * path.half * 0.86;
        const r = between(rng, 0.2, 0.4);
        if (Math.hypot(x, z) < PLAZA_RADIUS + 0.35 || pathDistance(x, z) > -r * 0.55) continue;
        if (laid.some((o) => Math.hypot(o.x - x, o.z - z) < (o.r + r) * 0.98)) continue;
        laid.push({ x, z, r });
        const sides = 5 + Math.floor(rng() * 3);
        const g = new THREE.CylinderGeometry(r * 0.94, r, 0.09, sides, 1).toNonIndexed();
        const c = mix(LIME[Math.floor(rng() * 3)], color("#a98f6a"), rng() * 0.7).multiplyScalar(between(rng, 0.82, 1.02));
        g.computeVertexNormals();
        s.add(g, at(x, heightAt(x, z) + 0.005, z, rng() * 6, (rng() - 0.5) * 0.05, (rng() - 0.5) * 0.05, [1, 1, between(rng, 0.72, 1)]), c);
      }
    }
  }

  /* Fountain: octagonal basin, carved pedestal, two bowls */
  const y0 = heightAt(0, 0);
  const oct = (profile: [number, number][], seg = 8) => {
    const g = lathe(profile, seg).toNonIndexed();
    g.computeVertexNormals();
    return g;
  };
  const stone = weathered(color("#e2cfa6"), color("#bd9f72"), y0, 0.5);
  s.add(oct([[1.62, 0], [1.62, 0.12], [1.52, 0.16], [1.52, 0.5], [1.64, 0.54], [1.64, 0.66], [1.34, 0.66], [1.3, 0.5], [1.3, 0.1]]), at(0, y0, 0, Math.PI / 8), stone);
  s.add(oct([[0.36, 0.1], [0.36, 0.3], [0.22, 0.42], [0.17, 0.8], [0.24, 0.98], [0.2, 1.06]]), at(0, y0, 0), stone);
  s.add(lathe([[0.14, 1.02], [0.46, 1.1], [0.78, 1.28], [0.82, 1.34], [0.76, 1.34], [0.44, 1.2], [0.01, 1.16]], 24), at(0, y0, 0), stone);
  s.add(oct([[0.12, 1.14], [0.13, 1.3], [0.08, 1.4], [0.09, 1.66]]), at(0, y0, 0), stone);
  s.add(lathe([[0.08, 1.64], [0.26, 1.7], [0.4, 1.82], [0.42, 1.86], [0.37, 1.86], [0.2, 1.77], [0.01, 1.75]], 20), at(0, y0, 0), stone);
  s.add(lathe([[0.07, 1.74], [0.05, 1.88], [0.09, 1.95], [0.06, 2.03], [0.01, 2.06]], 10), at(0, y0, 0), stone);

  /* Falaj: two lines of dressed stone */
  {
    const dx = FALAJ.to.x - FALAJ.from.x;
    const dz = FALAJ.to.z - FALAJ.from.z;
    const len = Math.hypot(dx, dz);
    const a = Math.atan2(dz, dx);
    const n = Math.round(len / 0.42);
    for (let i = 0; i < n; i++)
      for (const side of [-1, 1]) {
        const t = (i + 0.5) / n;
        const x = FALAJ.from.x + dx * t - Math.sin(a) * side * 0.33;
        const z = FALAJ.from.z + dz * t + Math.cos(a) * side * 0.33;
        s.add(block(0.4, 0.26, 0.2, 0.03), at(x, 0.1 + rng() * 0.02, z, -a + (rng() - 0.5) * 0.06), mix(LIME[0], LIME[1], rng()).multiplyScalar(between(rng, 0.85, 1.02)));
      }
  }

  /* Boulders around the pond */
  for (let i = 0; i < 46; i++) {
    const a = (i / 46) * 6.283 + rng() * 0.08;
    const r = pondRadiusAt(a) + between(rng, -0.05, 0.3);
    const x = POND.x + Math.cos(a) * r;
    const z = POND.z + Math.sin(a) * r;
    if (Math.hypot(x - FALAJ.to.x, z - FALAJ.to.z) < 0.7) continue;
    const big = rng() > 0.8 ? between(rng, 0.38, 0.6) : between(rng, 0.17, 0.32);
    rock(s, x, heightAt(x, z) + big * 0.12, z, big, rng, i);
  }
  /* A few resting in the grass */
  for (let i = 0; i < 26; i++) {
    const a = rng() * 6.283;
    const r = between(rng, 9, 36);
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (pathDistance(x, z) < 0.5) continue;
    const size = between(rng, 0.16, 0.42);
    rock(s, x, heightAt(x, z) + size * 0.1, z, size, rng, i + 50);
  }

  arcade(s);
  BENCHES.forEach((b) => bench(s, b.x, b.z, b.angle));
  well(s);
  signPosts(s);

  /* Clay jars */
  const jars: [number, number, number][] = [
    [-2.6, 3.55, 1], [2.7, 3.45, 0.85], [-3.3, -2.9, 0.9], [2.4, -3.8, 1.05], [-6.35, -16.7, 1.35], [6.35, -16.7, 1.35],
    [-5.6, -16.4, 0.8], [WELL.x + 1.7, WELL.z + 0.9, 1], [WELL.x + 2.1, WELL.z + 0.35, 0.65],
  ];
  for (const [x, z, k] of jars) {
    const y = heightAt(x, z) - 0.02;
    s.add(
      lathe([[0.12, 0], [0.22, 0.05], [0.31, 0.24], [0.3, 0.42], [0.19, 0.58], [0.16, 0.66], [0.22, 0.72], [0.18, 0.72], [0.12, 0.62]], 14),
      at(x, y, z, 0, 0, 0, [k, k, k]),
      (p) => mix(CLAY[1], CLAY[0], Math.min(1, (p.y - y) / (0.7 * k)) * 0.8 + 0.2 * noise2(p.x * 9, p.y * 9)),
    );
  }

  /* Lanterns flanking the main walk */
  const lanterns: [number, number][] = [
    [-2.2, 7.6], [2.5, 7.2], [2.3, 13.0], [2.6, 20.8], [-1.6, 17.6], [-2.0, -7.8], [1.9, -8.2], [-8.2, 2.9], [-14.6, 1.6], [13.6, 6.4], [-9.8, -10.6],
  ];
  for (const [x, z] of lanterns) lantern(s, x, heightAt(x, z), z);
  return s.build();
}

function rock(s: Sculptor, x: number, y: number, z: number, size: number, rng: () => number, seed: number) {
  const base = mix(color("#a8977a"), color("#c9b590"), rng());
  const moss = color("#6d7a42");
  s.blob(
    new V(x, y, z),
    new V(size * between(rng, 0.9, 1.3), size * between(rng, 0.55, 0.8), size),
    3,
    (n) => mix(base.clone().multiplyScalar(0.62 + 0.38 * Math.max(0, n.y * 0.6 + 0.5)), moss, Math.max(0, n.y - 0.55) * 0.9 * noise2(seed, n.x * 3)),
    (n) => 0.82 + 0.36 * noise2(n.x * 1.9 + seed * 3.3, n.y * 1.9 + n.z * 1.6),
    new THREE.Quaternion().setFromAxisAngle(new V(0, 1, 0), rng() * 6),
  );
}

/** A mud-brick arcade closes the main axis, like the old garden walls of Madinah. */
function arcade(s: Sculptor) {
  const { x, z, width, height, depth } = ARCADE;
  const y = heightAt(x, z) - 0.05;
  const shape = new THREE.Shape();
  const half = width / 2;
  shape.moveTo(-half, 0);
  shape.lineTo(-half, height - 0.5);
  shape.lineTo(-1.75, height - 0.5);
  shape.lineTo(-1.75, height);
  shape.lineTo(1.75, height);
  shape.lineTo(1.75, height - 0.5);
  shape.lineTo(half, height - 0.5);
  shape.lineTo(half, 0);
  shape.closePath();
  const opening = (cx: number, w: number, spring: number) => {
    const hole = new THREE.Path();
    const r = w / 2;
    hole.moveTo(cx - r, 0.001);
    hole.lineTo(cx - r, spring);
    // Gently pointed arch: two arcs meeting above centre
    const steps = 9;
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      hole.lineTo(cx - r * Math.cos((t * Math.PI) / 2) * (1 - 0.06 * Math.sin(t * Math.PI)), spring + r * 1.16 * Math.sin((t * Math.PI) / 2));
    }
    for (let i = steps - 1; i >= 0; i--) {
      const t = i / steps;
      hole.lineTo(cx + r * Math.cos((t * Math.PI) / 2) * (1 - 0.06 * Math.sin(t * Math.PI)), spring + r * 1.16 * Math.sin((t * Math.PI) / 2));
    }
    hole.lineTo(cx + r, 0.001);
    hole.closePath();
    shape.holes.push(hole);
  };
  opening(0, 2.3, 1.95);
  opening(-3.55, 1.9, 1.55);
  opening(3.55, 1.9, 1.55);
  const wall = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 1, curveSegments: 6 });
  const plaster = weathered(color("#d9b98a"), color("#c19a68"), y, 1.6);
  s.add(wall, at(x, y, z - depth / 2), plaster);

  // Vertices are sparse on flat walls, so texture comes from real courses and beams.
  const rng = createRng(5);
  for (const face of [-1, 1])
    for (let i = 0; i < 64; i++) {
      const bx = between(rng, -half + 0.3, half - 0.3);
      const by = between(rng, 0.2, height - 0.8);
      const inOpening = [0, -3.55, 3.55].some((c, k) => Math.abs(bx - c) < (k ? 1.2 : 1.42) && by < (k ? 2.85 : 3.4));
      if (inOpening) continue;
      s.add(block(between(rng, 0.26, 0.42), 0.14, 0.06, 0.02), at(x + bx, y + by, z + face * (depth / 2 + 0.045)), mix(color("#c49c69"), color("#e3c799"), rng()));
    }
  const cap = (cx: number, w: number, h: number) =>
    s.add(block(w, 0.16, depth + 0.34, 0.04), at(x + cx, y + h + 0.1, z), weathered(color("#e6cfa3"), color("#cba776"), y, 1));
  cap(0, 3.8, height);
  cap(-half + 1.85, 3.9, height - 0.5);
  cap(half - 1.85, 3.9, height - 0.5);
  for (let i = 0; i < 13; i++) {
    const bx = -half + 0.5 + (i / 12) * (width - 1);
    const high = Math.abs(bx) < 1.7;
    const g = new THREE.CylinderGeometry(0.065, 0.075, depth + 0.95, 7);
    s.add(g, at(x + bx, y + (high ? height - 0.24 : height - 0.74), z, 0, Math.PI / 2), WOOD[i % 3]);
  }
  // Stepped merlons
  for (const bx of [-1.45, -0.72, 0, 0.72, 1.45]) {
    s.add(block(0.4, 0.2, 0.4), at(x + bx, y + height + 0.27, z), color("#dcc092"));
    s.add(block(0.2, 0.16, 0.24), at(x + bx, y + height + 0.44, z), color("#e6cfa3"));
  }
}

function bench(s: Sculptor, x: number, z: number, angle: number) {
  const y = heightAt(x, z);
  const base = at(x, y, z, angle);
  const part = (g: THREE.BufferGeometry, m: THREE.Matrix4, c: THREE.Color) => s.add(g, base.clone().multiply(m), c);
  for (let i = 0; i < 4; i++) part(block(1.75, 0.055, 0.125, 0.018), at(0, 0.47, -0.21 + i * 0.145), WOOD[i % 3]);
  for (let i = 0; i < 3; i++) part(block(1.75, 0.12, 0.045, 0.018), at(0, 0.66 + i * 0.155, -0.33 - i * 0.035, 0, -0.18), WOOD[(i + 1) % 3]);
  for (const sx of [-0.74, 0.74]) {
    part(block(0.085, 0.47, 0.085), at(sx, 0.22, 0.2), WOOD[1]);
    part(block(0.085, 1.08, 0.085), at(sx, 0.52, -0.33, 0, -0.14), WOOD[1]);
    part(block(0.075, 0.075, 0.6), at(sx, 0.4, -0.05), WOOD[1]);
    part(block(0.095, 0.05, 0.62), at(sx, 0.72, -0.05), WOOD[2]);
    part(block(0.07, 0.28, 0.07), at(sx, 0.58, 0.19), WOOD[1]);
  }
}

function well(s: Sculptor) {
  const { x, z } = WELL;
  const y = heightAt(x, z) - 0.05;
  const rng = createRng(21);
  for (let course = 0; course < 4; course++)
    for (let i = 0; i < 13; i++) {
      const a = ((i + (course % 2) * 0.5) / 13) * 6.283;
      s.add(block(0.3, 0.2, 0.43, 0.05), at(x + Math.cos(a) * 0.95, y + 0.1 + course * 0.195, z + Math.sin(a) * 0.95, -a + (rng() - 0.5) * 0.06),
        mix(LIME[1], LIME[Math.floor(rng() * 3)], 0.6).multiplyScalar(0.72 + course * 0.08 + rng() * 0.06));
    }
  s.add(new THREE.CylinderGeometry(0.8, 0.8, 0.06, 20), at(x, y + 0.42, z), color("#1d2b20"));
  for (const side of [-1, 1]) {
    s.add(new THREE.CylinderGeometry(0.06, 0.085, 2.3, 7), at(x + side * 1.02, y + 1.12, z, 0, 0, side * 0.05), WOOD[1]);
  }
  s.add(new THREE.CylinderGeometry(0.07, 0.07, 2.35, 8), at(x, y + 2.12, z, 0, 0, Math.PI / 2), WOOD[0]);
  s.add(new THREE.CylinderGeometry(0.19, 0.19, 0.14, 14), at(x, y + 2.12, z, 0, 0, Math.PI / 2), WOOD[2]);
  s.add(new THREE.CylinderGeometry(0.013, 0.013, 0.95, 4), at(x + 0.02, y + 1.62, z + 0.18), color("#c9b184"));
  s.add(lathe([[0.01, 0], [0.13, 0], [0.17, 0.27], [0.14, 0.27], [0.11, 0.05]], 12), at(x + 0.02, y + 0.92, z + 0.18), WOOD[2]);
}

function signPosts(s: Sculptor) {
  const y = heightAt(SIGN.x, SIGN.z);
  const base = at(SIGN.x, y, SIGN.z, SIGN.angle);
  for (const side of [-1, 1])
    s.add(new THREE.CylinderGeometry(0.06, 0.08, 1.95, 7), base.clone().multiply(at(side * 1.42, 0.9, -0.03, 0, 0, side * 0.025)), WOOD[side < 0 ? 0 : 1]);
  s.add(block(3.1, 0.07, 0.12), base.clone().multiply(at(0, 1.72, -0.02)), WOOD[1]);
}

function lantern(s: Sculptor, x: number, y: number, z: number) {
  const iron = color("#4c3d2b");
  s.add(new THREE.CylinderGeometry(0.03, 0.045, 1.05, 6), at(x, y + 0.5, z), WOOD[1]);
  s.add(new THREE.CylinderGeometry(0.115, 0.09, 0.05, 6), at(x, y + 1.04, z), iron);
  s.surface = [0, 0, 6, 0];
  s.add(new THREE.CylinderGeometry(0.1, 0.075, 0.2, 6), at(x, y + 1.165, z), GLOW);
  s.surface = [0, 0, 0, 0];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * 6.283 + Math.PI / 6;
    s.add(new THREE.BoxGeometry(0.014, 0.22, 0.014), at(x + Math.sin(a) * 0.098, y + 1.165, z + Math.cos(a) * 0.098, a), iron);
  }
  s.add(new THREE.ConeGeometry(0.15, 0.14, 6), at(x, y + 1.345, z), iron);
  s.add(new THREE.SphereGeometry(0.028, 6, 5), at(x, y + 1.43, z), color("#b98d45"));
}

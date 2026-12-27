/** Low planting: flowers, shrubs, reeds, lilies and the bougainvillea on the arcade. */
import * as THREE from "three";
import { between, createRng, type Rng } from "./random";
import { color, mix, scatterDirections, Sculptor } from "./sculptor";

const V = THREE.Vector3;
const UP = new V(0, 1, 0);

function petals(s: Sculptor, c: THREE.Vector3, face: THREE.Vector3, n: number, len: number, wide: number, a: THREE.Color, b: THREE.Color, lift: number, spin = 0) {
  const t1 = (Math.abs(face.y) > 0.9 ? new V(1, 0, 0) : UP.clone()).cross(face).normalize();
  const t2 = face.clone().cross(t1);
  for (let i = 0; i < n; i++) {
    const q = spin + (i / n) * 6.283;
    const d = t1.clone().multiplyScalar(Math.cos(q)).addScaledVector(t2, Math.sin(q)).addScaledVector(face, lift).normalize();
    s.leaf(c, d, face, len, wide, a, b, face.clone().addScaledVector(d, 0.3), 0.05);
  }
}

function stem(s: Sculptor, rng: Rng, x: number, z: number, h: number): THREE.Vector3 {
  const top = new V(x + (rng() - 0.5) * 0.1, h, z + (rng() - 0.5) * 0.1);
  s.limb([new V(x, 0, z), top], () => 0.009, 3, () => color("#6b8a3c"), (t) => t);
  s.surface = [0.4, 0.2, 0.5, 0.2];
  for (let i = 0; i < 3; i++) {
    const a = rng() * 6.283;
    const d = new V(Math.cos(a), 0.9, Math.sin(a)).normalize();
    s.leaf(new V(x, h * 0.12 * i, z), d, new V(-d.x, 0.7, -d.z).normalize(), h * 0.55, 0.05, color("#44632a"), color("#83a047"), new V(d.x * 0.3, 1, d.z * 0.3));
  }
  s.surface = [1, 0.3, 0.7, 0.15];
  return top;
}

export type FlowerKind = "rose" | "daisy" | "lavender" | "poppy";
export const FLOWER_KINDS: FlowerKind[] = ["rose", "daisy", "lavender", "poppy"];

/** A small clump of one kind of flower, instanced across the beds. */
export function flowerClump(kind: FlowerKind): THREE.BufferGeometry {
  const s = new Sculptor();
  const rng = createRng(FLOWER_KINDS.indexOf(kind) + 31);
  const count = kind === "lavender" ? 9 : 5;
  for (let i = 0; i < count; i++) {
    const a = rng() * 6.283;
    const r = Math.sqrt(rng()) * 0.24;
    const top = stem(s, rng, Math.cos(a) * r, Math.sin(a) * r, between(rng, 0.24, 0.42));
    const face = new V((rng() - 0.5) * 0.7, 1, (rng() - 0.5) * 0.7 + 0.25).normalize();
    if (kind === "rose") {
      const outer = mix(color("#e58d95"), color("#f2b4a8"), rng());
      const inner = color("#c95468");
      petals(s, top, face, 6, 0.085, 0.085, inner, outer, 0.35, rng());
      petals(s, top.clone().addScaledVector(face, 0.012), face, 5, 0.062, 0.07, inner, outer, 1.0, rng());
      petals(s, top.clone().addScaledVector(face, 0.02), face, 4, 0.045, 0.05, inner, inner, 2.2, rng());
    } else if (kind === "daisy") {
      petals(s, top, face, 9, 0.075, 0.034, color("#fffaf0"), color("#fff6e2"), 0.15, rng());
      s.blob(top.clone().addScaledVector(face, 0.008), new V(0.021, 0.018, 0.021), 1, () => color("#eab13a"));
    } else if (kind === "poppy") {
      const c = mix(color("#f0a53c"), color("#f7c95c"), rng());
      petals(s, top, face, 5, 0.085, 0.095, color("#d9782a"), c, 0.55, rng());
    } else {
      for (let k = 0; k < 7; k++) {
        const p = top.clone().add(new V(0, k * 0.026 - 0.05, 0));
        petals(s, p, UP, 4, 0.034 * (1 - k * 0.09), 0.024, color("#7d6aa6"), color("#b3a0cf"), 0.5, k);
      }
    }
  }
  return s.build();
}

/** Rounded flowering shrub (rose, jasmine or plain myrtle). */
export function shrub(kind: "rose" | "jasmine" | "myrtle"): THREE.BufferGeometry {
  const s = new Sculptor();
  const rng = createRng(kind.length * 17);
  const lobes = [
    { c: new V(0, 0.38, 0), r: 0.46 },
    { c: new V(0.36, 0.28, 0.12), r: 0.33 },
    { c: new V(-0.32, 0.3, 0.16), r: 0.35 },
    { c: new V(0.02, 0.28, -0.32), r: 0.33 },
  ];
  const deep = color(kind === "myrtle" ? "#4c6a34" : "#34552a");
  const lit = color(kind === "myrtle" ? "#a2b766" : "#7d9d48");
  for (const l of lobes) {
    s.surface = [0.1, 0, 0, 0];
    s.blob(l.c, new V(l.r, l.r, l.r).multiplyScalar(0.8), 2, () => color("#263c1d"));
    for (const d of scatterDirections(90, rng, -0.5)) {
      const p = l.c.clone().addScaledVector(d, l.r * between(rng, 0.8, 1));
      const dir = d.clone().multiplyScalar(0.5).add(new V(rng() - 0.5, rng() - 0.3, rng() - 0.5)).normalize();
      const open = Math.min(1, Math.max(0, p.y / 0.8));
      s.surface = [0.25, 0.4, 0.6 * open, 0.4];
      s.leaf(p, dir, d, 0.15, 0.085, mix(color("#263c1d"), deep, open), mix(deep, lit, open * (0.5 + rng() * 0.6)), d, 0.05);
      if (kind !== "myrtle" && d.y > -0.1 && rng() < 0.2) {
        s.surface = [0.25, 0.2, 0.5, 0.1];
        const q = p.clone().addScaledVector(d, 0.05);
        if (kind === "rose") {
          petals(s, q, d, 6, 0.085, 0.085, color("#c65569"), color("#eda1a2"), 0.45, rng());
          petals(s, q, d, 4, 0.055, 0.065, color("#b8455c"), color("#e58d95"), 1.4, rng());
        } else petals(s, q, d, 5, 0.062, 0.045, color("#fdf6e4"), color("#fffdf6"), 0.3, rng());
      }
    }
  }
  return s.build();
}

export function reeds(): THREE.BufferGeometry {
  const s = new Sculptor();
  const rng = createRng(9);
  for (let i = 0; i < 26; i++) {
    const a = rng() * 6.283;
    const r = Math.sqrt(rng()) * 0.3;
    const p = new V(Math.cos(a) * r, -0.1, Math.sin(a) * r);
    const d = new V(Math.cos(a) * 0.25, 1, Math.sin(a) * 0.25).normalize();
    s.surface = [0.8, 0.3, 0.7, 0.3];
    s.leaf(p, d, new V(Math.cos(a), 0, Math.sin(a)), between(rng, 0.7, 1.3), 0.04, color("#4b682f"), color("#a9b85e"), new V(d.x, 0.8, d.z), 0.08);
  }
  for (let i = 0; i < 5; i++) {
    const p = new V((rng() - 0.5) * 0.4, 0, (rng() - 0.5) * 0.4);
    const h = between(rng, 0.95, 1.3);
    s.limb([p, p.clone().add(new V(0.03, h, 0))], () => 0.009, 3, () => color("#8a9a50"), (t) => t);
    s.surface = [1, 0, 0, 0];
    s.blob(p.clone().add(new V(0.03, h, 0)), new V(0.026, 0.11, 0.026), 1, () => color("#7a4f2c"));
  }
  return s.build();
}

export function waterLilies(): THREE.BufferGeometry {
  const s = new Sculptor();
  const rng = createRng(12);
  const spots: [number, number][] = [[-1.5, 1.4], [-0.8, 2.0], [-2.1, 0.6], [1.6, -1.8], [2.2, -1.2], [1.0, -2.3], [2.0, 1.5], [-0.4, 1.3], [2.5, -0.4]];
  spots.forEach(([x, z], k) => {
    const r = between(rng, 0.2, 0.36);
    const spin = rng() * 6;
    const g = new THREE.CircleGeometry(r, 16, spin, 5.85);
    g.rotateX(-Math.PI / 2);
    const m = new THREE.Matrix4().makeTranslation(x, 0.018, z);
    s.surface = [0, 0, 0.1, 0.75];
    s.add(g, m, (p) => mix(color("#557a35"), color("#8caf52"), Math.hypot(p.x - x, p.z - z) / r));
    if (k % 2 === 0) {
      s.surface = [0, 0, 0.6, 0.2];
      const c = new V(x + 0.05, 0.035, z);
      petals(s, c, UP, 9, 0.15, 0.06, color("#e9a9ab"), color("#fff1e8"), 0.45, 0);
      petals(s, c, UP, 7, 0.11, 0.05, color("#f1c1bb"), color("#fff6ee"), 1.3, 0.3);
      s.blob(c.clone().add(new V(0, 0.03, 0)), new V(0.025, 0.02, 0.025), 1, () => color("#efb93f"));
    }
  });
  return s.build();
}

/** Bougainvillea spilling over the arcade, in arcade-local coordinates. */
export function bougainvillea(width: number, height: number, depth: number): THREE.BufferGeometry {
  const s = new Sculptor();
  const rng = createRng(64);
  const flowers = [color("#c2406f"), color("#d9628a"), color("#e58aa0"), color("#b23463")];
  const spray = (x: number, y: number, z: number, r: number, n: number) => {
    for (const d of scatterDirections(n, rng, -0.8)) {
      const p = new V(x, y, z).addScaledVector(d, r * between(rng, 0.45, 1));
      const isFlower = rng() < 0.62;
      const dir = d.clone().multiplyScalar(0.5).add(new V(rng() - 0.5, rng() - 0.65, rng() - 0.5)).normalize();
      const open = 0.6 + 0.4 * d.y;
      s.surface = [0.35, 0.6, 0.8, 0.2];
      if (isFlower) {
        const c = flowers[Math.floor(rng() * 4)].clone().multiplyScalar(0.65 + open * 0.4);
        petals(s, p, d, 3, 0.12, 0.115, c, c, 0.5, rng() * 6);
      } else s.leaf(p, dir, d, 0.15, 0.09, color("#2f4d25"), color("#7d9a48"), d, 0.1);
    }
  };
  const half = width / 2;
  for (let i = 0; i < 9; i++) spray(half - 0.3 - i * 0.42, height - 0.28 + Math.sin(i) * 0.12, depth * 0.35, 0.42, 58);
  for (let i = 0; i < 6; i++) spray(half - 0.25 + rng() * 0.2, height - 0.7 - i * 0.42, depth * 0.55, 0.38 - i * 0.03, 46);
  for (let i = 0; i < 3; i++) spray(half - 2.0 + rng() * 0.2, height - 0.75 - i * 0.34, depth * 0.62, 0.28 - i * 0.05, 30);
  for (let i = 0; i < 6; i++) spray(-half + 0.3 + i * 0.4, height - 0.3, depth * 0.35, 0.36, 44);
  for (let i = 0; i < 4; i++) spray(-half + 0.15, height - 0.7 - i * 0.4, depth * 0.55, 0.32 - i * 0.04, 36);
  return s.build();
}

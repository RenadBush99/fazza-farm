import * as THREE from "three";
import { between, createRng } from "../random";
import { color, mix, Sculptor } from "../sculptor";
import { growCanopy, onCanopy, type Cluster } from "./canopy";

const V = THREE.Vector3;
const v = (x: number, y: number, z: number) => new V(x, y, z);

/** Fewer, larger leaves on phones; many fine ones on desktop. */
const size = (min: number, max: number, detail: number): [number, number] => [min * (1.08 - detail * 0.3), max * (1.08 - detail * 0.3)];

function bark(dark: string, light: string) {
  const a = color(dark);
  const b = color(light);
  return (t: number, around: number) => mix(a, b, 0.35 + 0.35 * Math.sin(around * 3 + t * 9) + t * 0.2);
}

function blossom(s: Sculptor, p: THREE.Vector3, n: THREE.Vector3, size: number, petal: THREE.Color, heart: THREE.Color, spin: number) {
  const t1 = (Math.abs(n.y) > 0.9 ? v(1, 0, 0) : v(0, 1, 0)).cross(n).normalize();
  const t2 = n.clone().cross(t1);
  s.surface = [0.6, 0.3, 0.6, 0.1];
  for (let i = 0; i < 5; i++) {
    const a = spin + (i / 5) * 6.283;
    const d = t1.clone().multiplyScalar(Math.cos(a)).addScaledVector(t2, Math.sin(a)).addScaledVector(n, 0.35).normalize();
    s.leaf(p, d, n, size, size * 0.72, petal, petal, n, 0);
  }
  s.blob(p.clone().addScaledVector(n, size * 0.18), v(size * 0.2, size * 0.2, size * 0.2), 0, () => heart);
}

/** Lemon: slender, upright and airy, several tapering tufts, pointed yellow fruit and white blossom. */
export function sculptLemon(seed: number, detail: number): THREE.BufferGeometry {
  const rng = createRng(seed);
  const s = new Sculptor();
  const tint = bark("#6a5540", "#a58d6c");
  const lean = between(rng, -0.12, 0.12);
  const clusters: Cluster[] = [
    { c: v(lean, 2.95, 0), r: v(0.66, 0.78, 0.66) },
    { c: v(0.66, 2.3, 0.2), r: v(0.68, 0.7, 0.66) },
    { c: v(-0.62, 2.42, 0.28), r: v(0.66, 0.72, 0.64) },
    { c: v(-0.12, 2.18, -0.64), r: v(0.68, 0.68, 0.62) },
    { c: v(0.12, 1.88, 0.62), r: v(0.64, 0.54, 0.56) },
  ];
  clusters.forEach((c) => c.c.add(v((rng() - 0.5) * 0.18, (rng() - 0.5) * 0.16, (rng() - 0.5) * 0.18)));
  const fork = v(lean * 0.3, 0.75, 0);
  s.limb([v(0, -0.15, 0), v(0.03, 0.35, 0.02), fork], (t) => 0.135 - t * 0.035 + 0.06 * Math.pow(1 - t, 6), 8, tint);
  for (const c of clusters) {
    const mid = fork.clone().lerp(c.c, 0.5).add(v(0, -0.1, 0));
    s.limb([fork.clone().add(v(0, -0.06, 0)), mid, c.c], (t) => 0.075 * (1 - t * 0.6), 5, tint, (t) => t * 0.4);
  }
  growCanopy(s, rng, clusters, {
    leaves: 460 + detail * 1240, length: size(0.3, 0.41, detail), width: 0.5 + (1 - detail) * 0.12, droop: 0.12, rosette: 2,
    core: color("#2f4a1c"), deep: color("#4f7a2b"), light: color("#8db445"), sun: color("#d3dc74"), gloss: 0.55, flutter: 0.6,
  });
  const yellow = color("#f7cf2a");
  const lime = color("#dcb41f");
  const down = new THREE.Quaternion();
  for (const { p, n } of onCanopy(rng, clusters, Math.round(20 + detail * 10), -0.75, 0.45, 1.05)) {
    s.growFrom.copy(p);
    s.growAt = 0.84;
    s.surface = [0.6, 0.05, 0.15, 0.85];
    down.setFromAxisAngle(v(n.z, 0, -n.x).normalize(), 0.35);
    // Tapered to a nipple at the tip, so it can't be mistaken for an orange
    s.blob(p.clone().add(v(0, -0.08, 0)), v(0.103, 0.158, 0.103), 3, (m) => mix(lime, yellow, m.y * 0.4 + 0.6), (m) => 1 + (m.y < -0.9 ? 0.2 : 0) + (m.y > 0.95 ? 0.06 : 0), down);
  }
  for (const { p, n } of onCanopy(rng, clusters, Math.round(10 + detail * 12), -0.1, 0.9, 1.08)) {
    s.growFrom.copy(p);
    s.growAt = 0.8;
    blossom(s, p, n, 0.085, color("#fffaf0"), color("#f3c64a"), rng() * 6);
  }
  return s.build();
}

/** Orange: a clipped, dense, near-perfect globe on a straight trunk, heavy with round fruit. */
export function sculptOrange(seed: number, detail: number): THREE.BufferGeometry {
  const rng = createRng(seed);
  const s = new Sculptor();
  const tint = bark("#5b4632", "#94795a");
  const clusters: Cluster[] = [
    { c: v(0, 2.62, 0), r: v(1.42, 1.3, 1.42) },
    { c: v(0.72, 2.25, 0.5), r: v(0.86, 0.82, 0.86) },
    { c: v(-0.76, 2.35, 0.34), r: v(0.84, 0.82, 0.84) },
    { c: v(0.05, 2.25, -0.8), r: v(0.86, 0.82, 0.82) },
    { c: v(0.1, 3.2, 0.12), r: v(0.94, 0.78, 0.94) },
  ];
  clusters.forEach((c) => c.c.add(v((rng() - 0.5) * 0.14, (rng() - 0.5) * 0.12, (rng() - 0.5) * 0.14)));
  const top = v((rng() - 0.5) * 0.15, 1.75, 0);
  s.limb([v(0, -0.15, 0), v(0.04, 0.5, 0.02), v(-0.02, 1.1, 0), top], (t) => 0.165 - t * 0.05 + 0.09 * Math.pow(1 - t, 7), 9, tint);
  for (let i = 0; i < 4; i++) {
    const a = i * 1.57 + rng();
    s.limb([top.clone().add(v(0, -0.5, 0)), v(Math.cos(a) * 0.55, 1.75, Math.sin(a) * 0.55), v(Math.cos(a) * 0.9, 2.3, Math.sin(a) * 0.9)], (t) => 0.07 * (1 - t * 0.6), 5, tint);
  }
  growCanopy(s, rng, clusters, {
    leaves: 560 + detail * 1700, length: size(0.3, 0.41, detail), width: 0.56 + (1 - detail) * 0.12, droop: 0.1, rosette: 2,
    core: color("#1c3517"), deep: color("#2f5a25"), light: color("#5f8f38"), sun: color("#a9bf52"), gloss: 0.7, flutter: 0.45,
  });
  const lit = color("#f98c1f");
  const under = color("#d95f12");
  for (const { p } of onCanopy(rng, clusters, Math.round(24 + detail * 16), -0.7, 0.62, 1.04)) {
    s.growFrom.copy(p);
    s.growAt = 0.84;
    s.surface = [0.6, 0.04, 0.12, 0.85];
    const r = between(rng, 0.125, 0.15);
    s.blob(p, v(r, r * 0.95, r), 3, (m) => mix(under, lit, m.y * 0.5 + 0.6));
  }
  for (const { p, n } of onCanopy(rng, clusters, Math.round(detail * 12), 0.1, 0.9, 1.06)) {
    s.growFrom.copy(p);
    s.growAt = 0.8;
    blossom(s, p, n, 0.08, color("#fffaf0"), color("#f3c64a"), rng() * 6);
  }
  return s.build();
}

/** Olive: ancient twisted trunk splitting low, floating silver-green clouds, slim leaves. */
export function sculptOlive(seed: number, detail: number): THREE.BufferGeometry {
  const rng = createRng(seed);
  const s = new Sculptor();
  const dark = color("#54493c");
  const pale = color("#a89a84");
  const gnarl = (phase: number) => (t: number, a: number) =>
    mix(dark, pale, 0.45 + 0.45 * Math.sin(a * 4 + t * 7 + phase));
  const knot = (base: number, end: number, phase: number) => (t: number, a: number) =>
    (base + (end - base) * Math.pow(t, 0.7)) * (1 + 0.2 * Math.sin(a * 4 + t * 7 + phase) * (1 - t * 0.6)) + base * 0.55 * Math.pow(1 - t, 8);

  const clusters: Cluster[] = [
    { c: v(-1.15, 2.6, 0.22), r: v(0.86, 0.62, 0.8) },
    { c: v(1.12, 2.85, 0.02), r: v(0.9, 0.66, 0.82) },
    { c: v(-0.28, 3.62, -0.12), r: v(0.98, 0.7, 0.92) },
    { c: v(0.28, 2.75, 0.98), r: v(0.74, 0.52, 0.66) },
    { c: v(-0.1, 2.85, -1.02), r: v(0.78, 0.56, 0.7) },
    { c: v(1.0, 3.55, -0.42), r: v(0.58, 0.44, 0.56) },
  ];
  clusters.forEach((c) => c.c.add(v((rng() - 0.5) * 0.3, (rng() - 0.5) * 0.24, (rng() - 0.5) * 0.3)));
  const sides = detail > 0.6 ? 13 : 8;
  const fork = v(0.1, 0.72, 0.04);
  s.limb([v(0, -0.2, 0), v(-0.1, 0.25, 0.05), fork], knot(0.36, 0.3, 0), sides, gnarl(0));
  const left = v(-0.5, 1.62, 0.1);
  const right = v(0.52, 1.75, -0.05);
  s.limb([fork.clone().add(v(0, -0.25, 0)), v(-0.36, 1.05, 0.16), left], knot(0.22, 0.12, 2), sides - 2, gnarl(2));
  s.limb([fork.clone().add(v(0, -0.25, 0)), v(0.42, 1.12, -0.14), right], knot(0.22, 0.12, 4), sides - 2, gnarl(4));
  clusters.forEach((c, i) => {
    const from = c.c.x < 0.05 ? left : right;
    const bend = from.clone().lerp(c.c, 0.5).add(v((rng() - 0.5) * 0.25, -0.12, (rng() - 0.5) * 0.25));
    s.limb([from.clone().add(v(0, -0.08, 0)), bend, c.c], (t) => 0.095 * (1 - t * 0.65), 5, gnarl(i), (t) => t * 0.4);
  });
  growCanopy(s, rng, clusters, {
    leaves: 860 + detail * 1740, length: size(0.27, 0.39, detail), width: 0.24 + (1 - detail) * 0.1, droop: 0.05, rosette: 4,
    core: color("#49563a"), deep: color("#6b7b55"), light: color("#a5b189"), sun: color("#dfe2bd"), gloss: 0.3, flutter: 0.8,
  });
  const ripe = [color("#3b2c3d"), color("#5f6b2c"), color("#6d3f4a")];
  for (const { p } of onCanopy(rng, clusters, Math.round(30 + detail * 40), -0.9, 0.5, 1.05)) {
    s.growFrom.copy(p);
    s.growAt = 0.84;
    s.surface = [0.6, 0.06, 0.08, 0.9];
    const c = ripe[Math.floor(rng() * 3)];
    s.blob(p.clone().add(v(0, -0.05, 0)), v(0.044, 0.062, 0.044), 1, (m) => c.clone().multiplyScalar(0.8 + m.y * 0.3));
  }
  return s.build();
}

/** Mango: a broad, heavy dome of long weeping leaves, bronze young growth, fruit on long stems. */
export function sculptMango(seed: number, detail: number): THREE.BufferGeometry {
  const rng = createRng(seed);
  const s = new Sculptor();
  const tint = bark("#4a3a2d", "#80684e");
  const clusters: Cluster[] = [
    { c: v(0, 4.15, 0), r: v(1.5, 1.05, 1.5) },
    { c: v(1.32, 3.25, 0.28), r: v(1.12, 0.92, 1.05) },
    { c: v(-1.3, 3.35, 0.38), r: v(1.12, 0.95, 1.05) },
    { c: v(0.12, 3.2, -1.32), r: v(1.1, 0.9, 1.0) },
    { c: v(0.05, 3.05, 1.3), r: v(1.08, 0.82, 0.96) },
  ];
  clusters.forEach((c) => c.c.add(v((rng() - 0.5) * 0.24, (rng() - 0.5) * 0.2, (rng() - 0.5) * 0.24)));
  const fork = v(0.05, 1.55, 0);
  s.limb([v(0, -0.2, 0), v(-0.05, 0.7, 0.03), fork], (t, a) => (0.27 - t * 0.06 + 0.15 * Math.pow(1 - t, 6)) * (1 + 0.05 * Math.sin(a * 5)), 10, tint);
  for (const c of clusters) {
    const mid = fork.clone().lerp(c.c, 0.5).add(v(0, -0.16, 0));
    s.limb([fork.clone().add(v(0, -0.2, 0)), mid, c.c], (t) => 0.14 * (1 - t * 0.6), 6, tint, (t) => t * 0.3);
  }
  const foliage = {
    leaves: 860 + detail * 1640, length: size(0.5, 0.72, detail), width: 0.25 + (1 - detail) * 0.08, droop: 0.55, rosette: 6,
    core: color("#1f3a1d"), deep: color("#34602b"), light: color("#6f9a3f"), sun: color("#b7bd55"), gloss: 0.6, flutter: 0.4,
  };
  growCanopy(s, rng, clusters, foliage);
  // Flushes of copper-pink new leaves at the crown
  for (const { p, n } of onCanopy(rng, clusters, Math.round(9 + detail * 7), 0.25, 0.95, 1.02)) {
    s.growFrom.copy(p);
    s.growAt = 0.76;
    for (let k = 0; k < 6; k++) {
      const a = k * 1.047 + rng() * 0.4;
      const d = v(Math.cos(a), 0.45, Math.sin(a)).addScaledVector(n, 0.5).normalize();
      s.surface = [0.8, 0.5, 0.9, 0.5];
      s.leaf(p, d, n, between(rng, 0.32, 0.44), 0.11, color("#8a5a2c"), mix(color("#c9743f"), color("#d9a24c"), rng()), n, 0.35);
    }
  }
  const stem = color("#7d8a42");
  const green = color("#93a63a");
  const gold = color("#f3a92c");
  const blush = color("#d9472b");
  const tilt = new THREE.Quaternion();
  for (const { p, n } of onCanopy(rng, clusters, Math.round(15 + detail * 9), -0.55, 0.05, 1.04)) {
    if (p.y < 2.45) continue;
    const hang = p.clone().add(v(n.x * 0.08, -between(rng, 0.28, 0.5), n.z * 0.08));
    s.growFrom.copy(p);
    s.growAt = 0.84;
    s.limb([p, hang], () => 0.014, 3, () => stem, () => 0.65);
    s.surface = [0.7, 0.02, 0.15, 0.85];
    tilt.setFromAxisAngle(v(n.z, 0, -n.x).normalize(), 0.3);
    const facing = rng() * 6.28;
    s.blob(hang.clone().add(v(0, -0.15, 0)), v(0.125, 0.185, 0.112), 3, (m) => {
      const b = 0.5 + 0.5 * Math.sin(Math.atan2(m.z, m.x) + facing);
      return mix(mix(green, gold, 0.5 - m.y * 0.6), blush, b * (0.45 + m.y * 0.35));
    }, (m) => 1 + 0.12 * m.x * -m.y, tilt);
  }
  return s.build();
}

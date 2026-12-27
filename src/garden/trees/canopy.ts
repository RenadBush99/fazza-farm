import * as THREE from "three";
import { between, type Rng } from "../random";
import { mix, scatterDirections, type Sculptor } from "../sculptor";

const V = THREE.Vector3;

export type Cluster = { c: THREE.Vector3; r: THREE.Vector3 };

export type Foliage = {
  leaves: number;
  length: [number, number];
  width: number;
  /** How strongly leaves hang (0 upright … 1 weeping). */
  droop: number;
  /** Leaves sprouting from the same twig. */
  rosette: number;
  core: THREE.Color;
  deep: THREE.Color;
  light: THREE.Color;
  sun: THREE.Color;
  gloss: number;
  flutter: number;
};

/** Is this point buried inside another cluster? */
export function buried(p: THREE.Vector3, clusters: Cluster[], own: number, margin = 0.8): boolean {
  return clusters.some((o, i) => {
    if (i === own) return false;
    const dx = (p.x - o.c.x) / o.r.x;
    const dy = (p.y - o.c.y) / o.r.y;
    const dz = (p.z - o.c.z) / o.r.z;
    return dx * dx + dy * dy + dz * dz < margin * margin;
  });
}

/** Covers clusters with real leaves over a dark core, so light falls softly across the mass. */
export function growCanopy(s: Sculptor, rng: Rng, clusters: Cluster[], f: Foliage) {
  const low = Math.min(...clusters.map((c) => c.c.y - c.r.y));
  const high = Math.max(...clusters.map((c) => c.c.y + c.r.y));
  const middle = clusters.reduce((m, c) => m.add(c.c), new V()).divideScalar(clusters.length);
  const area = clusters.map((c) => c.r.x * c.r.y + c.r.x * c.r.z + c.r.y * c.r.z);
  const total = area.reduce((a, b) => a + b, 0);

  clusters.forEach((cl, ci) => {
    const lift = (cl.c.y - low) / (high - low);
    s.growFrom.copy(cl.c);
    s.growAt = 0.56 + lift * 0.22; // after its leaves, so the dark heart never shows bare
    s.surface = [0.3 + lift * 0.5, 0, 0, 0];
    s.blob(cl.c, cl.r.clone().multiplyScalar(0.78), 4, (n) => mix(f.core, f.deep, 0.15 + 0.4 * Math.max(0, n.y)),
      (n) => 1 + 0.08 * Math.sin(n.x * 7 + ci) * Math.cos(n.z * 6));

    const twigs = Math.round(((f.leaves * area[ci]) / total / f.rosette) * 1.0);
    for (const d of scatterDirections(twigs, rng, -0.86)) {
      const depth = between(rng, 0.8, 1.02);
      const at = cl.c.clone().add(d.clone().multiply(cl.r).multiplyScalar(depth));
      if (buried(at, clusters, ci)) continue;
      const outward = d.clone().divide(cl.r).normalize();
      const whole = at.clone().sub(middle).normalize();
      const height = (at.y - low) / (high - low);
      // Baked occlusion: undersides and creases go dark, crowns catch the sun.
      const open = Math.min(1, Math.max(0, 0.3 + 0.42 * outward.y + 0.42 * height + (depth - 0.8) * 1.1));
      s.growFrom.copy(cl.c).lerp(at, 0.3);
      s.growAt = 0.3 + height * 0.34 + rng() * 0.12;
      for (let k = 0; k < f.rosette; k++) {
        const spin = (k / f.rosette) * 6.283 + rng() * 1.2;
        const t1 = new V(0, 1, 0).cross(outward);
        if (t1.lengthSq() < 0.01) t1.set(1, 0, 0);
        t1.normalize();
        const t2 = outward.clone().cross(t1);
        const spreadAmount = f.rosette > 1 ? 0.95 : 0.85;
        const dir = outward.clone().multiplyScalar(0.5)
          .addScaledVector(t1, Math.cos(spin) * spreadAmount)
          .addScaledVector(t2, Math.sin(spin) * spreadAmount)
          .add(new V(0, 0.2 - f.droop * 1.1, 0)).normalize();
        const len = between(rng, f.length[0], f.length[1]);
        const shade = outward.clone().multiplyScalar(0.75).addScaledVector(whole, 0.45)
          .add(new V((rng() - 0.5) * 0.5, (rng() - 0.5) * 0.4 + 0.12, (rng() - 0.5) * 0.5));
        const root = mix(f.core, f.deep, open);
        const tip = mix(mix(f.deep, f.light, open), f.sun, Math.max(0, open - 0.45) * rng() * 1.3);
        s.surface = [0.35 + height * 0.55, f.flutter, 0.75 * open, f.gloss];
        s.leaf(at, dir, outward, len, len * f.width, root, tip, shade, f.droop * 0.5);
      }
    }
  });
}

/** Points on the visible outside of the canopy, for fruit and blossom. */
export function onCanopy(rng: Rng, clusters: Cluster[], count: number, minY: number, maxY: number, depth: number) {
  const out: { p: THREE.Vector3; n: THREE.Vector3 }[] = [];
  for (let tries = 0; tries < count * 30 && out.length < count; tries++) {
    const ci = Math.floor(rng() * clusters.length);
    const cl = clusters[ci];
    const y = between(rng, minY, maxY);
    const a = rng() * 6.283;
    const r = Math.sqrt(1 - y * y);
    const n = new V(Math.cos(a) * r, y, Math.sin(a) * r);
    const p = cl.c.clone().add(n.clone().multiply(cl.r).multiplyScalar(depth));
    if (buried(p, clusters, ci, 0.95) || out.some((o) => o.p.distanceTo(p) < 0.24)) continue;
    out.push({ p, n });
  }
  return out;
}

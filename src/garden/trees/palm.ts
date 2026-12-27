import * as THREE from "three";
import { between, createRng } from "../random";
import { color, mix, Sculptor } from "../sculptor";

const V = THREE.Vector3;

/** Date palm: leaning diamond-scarred trunk, arching pinnate fronds, amber date clusters. */
export function sculptPalm(seed: number, detail: number, wild = false): THREE.BufferGeometry {
  const rng = createRng(seed);
  const s = new Sculptor();
  const height = between(rng, 4.9, 5.7);
  const lean = between(rng, 0.25, 0.7);
  const turn = rng() * 6.28;
  const spine = [0, 0.3, 0.65, 1].map(
    (t) => new V(Math.cos(turn) * lean * t * t, height * t, Math.sin(turn) * lean * t * t),
  );

  const barkDark = color("#5d432c");
  const bark = color("#8d6d49");
  const barkLight = color("#b7976b");
  const radius = (t: number) => 0.2 + 0.13 * Math.pow(1 - t, 4) + 0.05 * Math.pow(t, 6);
  const curve = s.limb(spine, radius, detail > 0.6 ? 9 : 6, (t) => mix(barkDark, bark, 0.25 + t * 0.5), (t) => t * t * 0.35);

  // The stubs of old fronds spiral up the trunk; they are what makes a palm a palm.
  const rows = Math.round(26 * (0.45 + detail * 0.55));
  const perRow = detail > 0.6 ? 8 : 6;
  for (let j = 0; j < rows; j++) {
    const t = 0.02 + (j / rows) * 0.97;
    const c = curve.getPoint(t);
    const r = radius(t);
    const tall = (height / rows) * 1.55;
    for (let i = 0; i < perRow; i++) {
      const a = ((i + (j % 2) * 0.5) / perRow) * Math.PI * 2 + rng() * 0.12;
      const out = new V(Math.cos(a), 0, Math.sin(a));
      const base = c.clone().addScaledVector(out, r * 0.9);
      const dir = new V(out.x * 0.55, 1, out.z * 0.55).normalize();
      s.surface = [t * t * 0.35, 0, 0, 0];
      const shade = new V(out.x, 0.45, out.z);
      const w = ((Math.PI * 2 * r) / perRow) * 1.25;
      const lit = mix(bark, barkLight, rng());
      s.leaf(base, dir, out, tall * between(rng, 0.9, 1.15), w, barkDark, lit, shade, -0.05);
    }
  }

  const crown = curve.getPoint(1).add(new V(0, 0.05, 0));
  const deep = color(wild ? "#4d5f35" : "#3f5a2c");
  const green = color(wild ? "#7d8c55" : "#6f9145");
  const sun = color(wild ? "#b3b374" : "#b3c065");
  const rib = color("#b0a566");

  const fronds = Math.round(wild ? 20 : 22 + detail * 8);
  const pairs = Math.round((wild ? 11 : 13) + detail * 11);
  for (let f = 0; f < fronds; f++) {
    const k = f / fronds; // 0 = youngest, upright; 1 = oldest, hanging
    const a = f * 2.39996 + rng() * 0.3;
    const out = new V(Math.cos(a), 0, Math.sin(a));
    const pitch = between(rng, 1.22, 1.38) - k * 1.55;
    const length = between(rng, 2.35, 2.9) * (0.82 + 0.3 * Math.sin(Math.min(1, k + 0.3) * Math.PI * 0.6));
    const sag = 0.75 + k * 0.75;
    const rib3: THREE.Vector3[] = [];
    const steps = 7;
    const p = crown.clone().addScaledVector(out, 0.1);
    p.y -= k * 0.28;
    rib3.push(p.clone());
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const ang = pitch - sag * t * t * 1.25;
      p.addScaledVector(out, (Math.cos(ang) * length) / steps);
      p.y += (Math.sin(ang) * length) / steps;
      rib3.push(p.clone());
    }
    s.growFrom.copy(crown);
    s.growAt = 0.42 + (1 - k) * 0.32;
    const ribCurve = s.limb(rib3, (t) => 0.036 * (1 - t * 0.85), 3, (t) => mix(rib, green, t), (t) => 0.35 + t * 0.9);
    const age = mix(color("#a8b25a"), deep, Math.min(1, 0.25 + k * 1.1));
    const side = new V(-out.z, 0, out.x);
    for (let i = 0; i < pairs; i++) {
      const t = 0.12 + (i / (pairs - 1)) * 0.86;
      const at = ribCurve.getPoint(t);
      const tan = ribCurve.getTangent(t).normalize();
      const up = side.clone().cross(tan).normalize();
      if (up.y < 0) up.negate();
      const len = (0.3 + 0.5 * Math.sin(Math.PI * Math.pow(t, 0.72))) * between(rng, 0.9, 1.1);
      for (const sgn of [-1, 1]) {
        const dir = side.clone().multiplyScalar(sgn).addScaledVector(tan, 0.62 + t * 0.7).addScaledVector(up, 0.3).normalize();
        s.surface = [0.35 + t * 0.9, 0.55, 0.9, 0.35];
        const shade = up.clone().addScaledVector(dir, 0.35).addScaledVector(out, 0.25);
        const root = mix(deep, age, 0.35);
        const tip = mix(mix(green, age, 0.3), sun, 0.25 + rng() * 0.5 * (1 - k * 0.5));
        s.leaf(at, dir, up, len, (wild ? 0.105 : 0.075) + (1 - detail) * 0.03, root, tip, shade, 0.22 + k * 0.15);
      }
    }
  }

  // Hanging date clusters
  if (!wild) {
    const stalk = color("#d08a35");
    const ripe = [color("#a34f1c"), color("#c4752a"), color("#7c3517"), color("#dc9a3e")];
    const bunches = 6;
    for (let b = 0; b < bunches; b++) {
      const a = (b / bunches) * 6.283 + rng() * 0.5;
      const out = new V(Math.cos(a), 0, Math.sin(a));
      const start = crown.clone().add(new V(0, -0.12, 0));
      const hang = crown.clone().addScaledVector(out, between(rng, 0.6, 0.78));
      hang.y -= between(rng, 0.42, 0.62);
      s.growFrom.copy(start);
      s.growAt = 0.8;
      s.limb([start, start.clone().lerp(hang, 0.5).add(new V(0, 0.16, 0)), hang], () => 0.028, 3, () => stalk, () => 0.4);
      const n = Math.round(24 + detail * 26);
      for (let i = 0; i < n; i++) {
        const t = i / n;
        const spread = 0.23 * Math.sin(Math.PI * (0.2 + t * 0.72));
        const q = rng() * 6.28;
        const c = hang.clone().add(new V(Math.cos(q) * spread, 0.1 - t * 0.72, Math.sin(q) * spread));
        const tint = mix(ripe[Math.floor(rng() * 4)], ripe[1], 0.3);
        const dark = tint.clone().multiplyScalar(0.62);
        s.surface = [0.45 + t * 0.2, 0.05, 0.12, 0.9];
        s.blob(c, new V(0.05, 0.078, 0.05), detail > 0.6 ? 1 : 0, (nrm) => mix(dark, tint, nrm.y * 0.5 + 0.5));
      }
    }
  }
  return s.build();
}

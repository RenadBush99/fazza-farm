import * as THREE from "three";
import { lushness, pathDistance, pondDistance } from "./plan";

let noiseTexture: THREE.DataTexture | null = null;

/** Tileable fractal noise, four independent channels. */
export function getNoiseTexture(): THREE.DataTexture {
  if (noiseTexture) return noiseTexture;
  const size = 256;
  const data = new Uint8Array(size * size * 4);
  const hash = (x: number, y: number, s: number) => {
    let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 1442695041);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  const sums = new Float32Array(size * size);
  for (let c = 0; c < 4; c++) {
    sums.fill(0);
    let amp = 0.5;
    for (let o = 0, cells = 6; o < 5; o++, cells *= 2, amp *= 0.55) {
      for (let j = 0; j < size; j++) {
        const v = (j / size) * cells;
        const iy = Math.floor(v);
        const fy = v - iy;
        const sy = fy * fy * (3 - 2 * fy);
        for (let i = 0; i < size; i++) {
          const u = (i / size) * cells;
          const ix = Math.floor(u);
          const fx = u - ix;
          const sx = fx * fx * (3 - 2 * fx);
          const s = c * 7 + o;
          const x1 = (ix + 1) % cells;
          const y1 = (iy + 1) % cells;
          const a = hash(ix, iy, s) * (1 - sx) + hash(x1, iy, s) * sx;
          const b = hash(ix, y1, s) * (1 - sx) + hash(x1, y1, s) * sx;
          sums[j * size + i] += (a * (1 - sy) + b * sy) * amp;
        }
      }
    }
    let min = Infinity;
    let max = -Infinity;
    for (const v of sums) {
      if (v < min) min = v;
      if (v > max) max = v;
    }
    for (let i = 0; i < sums.length; i++) data[i * 4 + c] = ((sums[i] - min) / (max - min)) * 255;
  }
  noiseTexture = new THREE.DataTexture(data, size, size);
  noiseTexture.wrapS = noiseTexture.wrapT = THREE.RepeatWrapping;
  noiseTexture.magFilter = THREE.LinearFilter;
  noiseTexture.minFilter = THREE.LinearMipmapLinearFilter;
  noiseTexture.generateMipmaps = true;
  noiseTexture.anisotropy = 4;
  noiseTexture.needsUpdate = true;
  return noiseTexture;
}

export const PLAN_SPAN = 128;
const PLAN_SIZE = 512;
let planTexture: THREE.DataTexture | null = null;

/** R path distance · G pond distance · B lushness · A shade of nearby trees. */
export function getPlanTexture(): THREE.DataTexture {
  if (planTexture) return planTexture;
  const data = new Uint8Array(PLAN_SIZE * PLAN_SIZE * 4);
  const enc = (d: number) => Math.min(255, Math.max(0, ((d + 2) / 8) * 255));
  for (let j = 0; j < PLAN_SIZE; j++)
    for (let i = 0; i < PLAN_SIZE; i++) {
      const x = ((i + 0.5) / PLAN_SIZE - 0.5) * PLAN_SPAN;
      const z = ((j + 0.5) / PLAN_SIZE - 0.5) * PLAN_SPAN;
      const k = (j * PLAN_SIZE + i) * 4;
      data[k] = enc(pathDistance(x, z));
      data[k + 1] = enc(pondDistance(x, z));
      data[k + 2] = lushness(x, z) * 255;
    }
  planTexture = new THREE.DataTexture(data, PLAN_SIZE, PLAN_SIZE);
  planTexture.magFilter = planTexture.minFilter = THREE.LinearFilter;
  planTexture.needsUpdate = true;
  return planTexture;
}

/** Paints the soft pool of shade and worked soil at the foot of every tree. */
export function paintTreeShade(trees: { x: number; z: number; r: number }[]) {
  const texture = getPlanTexture();
  const data = texture.image.data as Uint8Array;
  for (let k = 3; k < data.length; k += 4) data[k] = 0;
  const px = PLAN_SIZE / PLAN_SPAN;
  for (const t of trees) {
    const cx = (t.x / PLAN_SPAN + 0.5) * PLAN_SIZE;
    const cz = (t.z / PLAN_SPAN + 0.5) * PLAN_SIZE;
    const r = t.r * px;
    for (let j = Math.max(0, Math.floor(cz - r)); j <= Math.min(PLAN_SIZE - 1, cz + r); j++)
      for (let i = Math.max(0, Math.floor(cx - r)); i <= Math.min(PLAN_SIZE - 1, cx + r); i++) {
        const d = Math.hypot(i + 0.5 - cx, j + 0.5 - cz) / r;
        if (d >= 1) continue;
        const k = (j * PLAN_SIZE + i) * 4 + 3;
        data[k] = Math.max(data[k], (1 - d * d) * 255);
      }
  }
  texture.needsUpdate = true;
}

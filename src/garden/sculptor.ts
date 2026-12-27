/**
 * Sculptor: accumulates hand-shaped geometry (branches, leaves, fruit, stone)
 * into one mesh, so a whole tree or all of the furniture is one draw call.
 *
 * Per-vertex data consumed by the shared material (see materials.ts):
 *  - color       baked albedo and ambient occlusion
 *  - aSurface    x sway, y flutter, z translucency, w gloss
 *  - aGrow       xyz the point a part unfurls from, w when it unfurls (0..1)
 */
import * as THREE from "three";
import type { Rng } from "./random";

const V = THREE.Vector3;
export type Surface = [sway: number, flutter: number, translucency: number, gloss: number];
export const SOLID: Surface = [0, 0, 0, 0];

const tmpA = new V();
const tmpB = new V();
const tmpC = new V();
const tmpN = new V();

export const color = (hex: string) => new THREE.Color(hex);
export const mix = (a: THREE.Color, b: THREE.Color, t: number) => a.clone().lerp(b, t);

type RingColor = (along: number, around: number) => THREE.Color;

export class Sculptor {
  private pos: number[] = [];
  private nor: number[] = [];
  private col: number[] = [];
  private sur: number[] = [];
  private gro: number[] = [];
  private idx: number[] = [];

  /** Applied to everything that follows until changed. */
  surface: Surface = SOLID;
  growFrom = new V();
  growAt = 0;

  get triangles() {
    return this.idx.length / 3;
  }

  private vertex(p: THREE.Vector3, n: THREE.Vector3, c: THREE.Color): number {
    this.pos.push(p.x, p.y, p.z);
    this.nor.push(n.x, n.y, n.z);
    this.col.push(c.r, c.g, c.b);
    this.sur.push(...this.surface);
    this.gro.push(this.growFrom.x, this.growFrom.y, this.growFrom.z, this.growAt);
    return this.pos.length / 3 - 1;
  }

  /** A tapering, gnarled limb following `points`. */
  limb(
    points: THREE.Vector3[],
    radius: (t: number, around: number) => number,
    sides: number,
    tint: RingColor,
    sway: (t: number) => number = () => 0,
  ) {
    const curve = points.length > 2 ? new THREE.CatmullRomCurve3(points) : new THREE.LineCurve3(points[0], points[1]);
    const rings = Math.max(2, points.length > 2 ? points.length * 2 : 2);
    let side = new V(1, 0, 0);
    let prev = -1;
    for (let i = 0; i <= rings; i++) {
      const t = i / rings;
      const centre = curve.getPoint(t);
      const tangent = curve.getTangent(t).normalize();
      side = side.sub(tangent.clone().multiplyScalar(side.dot(tangent))).normalize();
      const up = tangent.clone().cross(side);
      const first = this.pos.length / 3;
      this.surface = [sway(t), 0, 0, 0];
      for (let k = 0; k <= sides; k++) {
        const a = (k / sides) * Math.PI * 2;
        const n = side.clone().multiplyScalar(Math.cos(a)).addScaledVector(up, Math.sin(a));
        const r = radius(t, a);
        this.vertex(centre.clone().addScaledVector(n, r), n, tint(t, a));
      }
      if (prev >= 0)
        for (let k = 0; k < sides; k++) {
          this.idx.push(prev + k, prev + k + 1, first + k, first + k, prev + k + 1, first + k + 1);
        }
      prev = first;
    }
    this.surface = SOLID;
    return curve;
  }

  /**
   * One leaf: a creased blade that bends at its middle. `shade` is the normal
   * used for lighting; borrowing it from the canopy is what makes foliage read
   * as soft volume rather than confetti.
   */
  leaf(
    base: THREE.Vector3,
    dir: THREE.Vector3,
    face: THREE.Vector3,
    length: number,
    width: number,
    root: THREE.Color,
    tip: THREE.Color,
    shade: THREE.Vector3,
    droop = 0.15,
  ) {
    const across = tmpA.copy(dir).cross(face).normalize().multiplyScalar(width * 0.5);
    const mid = tmpB.copy(base).addScaledVector(dir, length * 0.45).addScaledVector(face, length * 0.07);
    const end = tmpC.copy(base).addScaledVector(dir, length);
    end.y -= droop * length;
    const n = tmpN.copy(shade).normalize();
    const saved = this.surface;
    const a = this.vertex(base, n, root);
    this.surface = [saved[0], saved[1] * 0.6, saved[2], saved[3]];
    const m = mix(root, tip, 0.55);
    const l = this.vertex(mid.clone().add(across), n, m);
    const r = this.vertex(mid.clone().sub(across), n, m);
    this.surface = saved;
    const e = this.vertex(end, n, tip);
    this.idx.push(a, r, l, l, r, e);
  }

  /** Soft ellipsoid; `shape` displaces the surface, `tint` colours it by its normal. */
  blob(
    centre: THREE.Vector3,
    radii: THREE.Vector3,
    detail: number,
    tint: (n: THREE.Vector3) => THREE.Color,
    shape: (n: THREE.Vector3) => number = () => 1,
    turn?: THREE.Quaternion,
  ) {
    const rows = 2 + detail;
    const cols = 4 + detail * 2;
    const first = this.pos.length / 3;
    for (let j = 0; j <= rows; j++) {
      const phi = (j / rows) * Math.PI;
      for (let i = 0; i <= cols; i++) {
        const a = (i / cols) * Math.PI * 2;
        const n = new V(Math.sin(phi) * Math.cos(a), Math.cos(phi), Math.sin(phi) * Math.sin(a));
        const p = n.clone().multiplyScalar(shape(n)).multiply(radii);
        const normal = n.clone().divide(radii).normalize();
        const c = tint(n);
        if (turn) {
          p.applyQuaternion(turn);
          normal.applyQuaternion(turn);
        }
        this.vertex(p.add(centre), normal, c);
      }
    }
    const w = cols + 1;
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++) {
        const a = first + j * w + i;
        if (j > 0) this.idx.push(a, a + 1, a + w);
        if (j < rows - 1) this.idx.push(a + 1, a + w + 1, a + w);
      }
  }

  /** Merge any three.js geometry, tinting it with slight handmade variation. */
  add(geometry: THREE.BufferGeometry, matrix: THREE.Matrix4, tint: THREE.Color | ((p: THREE.Vector3, n: THREE.Vector3) => THREE.Color)) {
    const p = geometry.attributes.position;
    const n = geometry.attributes.normal;
    const nm = new THREE.Matrix3().getNormalMatrix(matrix);
    const first = this.pos.length / 3;
    for (let i = 0; i < p.count; i++) {
      const vp = new V().fromBufferAttribute(p, i).applyMatrix4(matrix);
      const vn = new V().fromBufferAttribute(n, i).applyMatrix3(nm).normalize();
      this.vertex(vp, vn, tint instanceof THREE.Color ? tint : tint(vp, vn));
    }
    if (geometry.index) for (let i = 0; i < geometry.index.count; i++) this.idx.push(first + geometry.index.getX(i));
    else for (let i = 0; i < p.count; i++) this.idx.push(first + i);
    geometry.dispose();
  }

  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute("aSurface", new THREE.Float32BufferAttribute(this.sur, 4));
    g.setAttribute("aGrow", new THREE.Float32BufferAttribute(this.gro, 4));
    g.setIndex(this.idx);
    g.computeBoundingSphere();
    return g;
  }
}

/** Evenly scattered directions on a sphere (golden spiral) with a little disorder. */
export function scatterDirections(count: number, rng: Rng, minY = -1): THREE.Vector3[] {
  const out: THREE.Vector3[] = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  const spin = rng() * 6.28;
  for (let i = 0; i < count; i++) {
    const y = 1 - ((i + 0.5) / count) * (1 - minY);
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const a = golden * i + spin;
    out.push(
      new V(Math.cos(a) * r, y, Math.sin(a) * r)
        .add(new V(rng() - 0.5, rng() - 0.5, rng() - 0.5).multiplyScalar(0.22))
        .normalize(),
    );
  }
  return out;
}

import type * as THREE from "three";
import type { TreeType } from "../species";
import { sculptLemon, sculptMango, sculptOlive, sculptOrange } from "./orchard";
import { sculptPalm } from "./palm";

const SCULPTORS: Record<TreeType, (seed: number, detail: number) => THREE.BufferGeometry> = {
  palm: sculptPalm,
  lemon: sculptLemon,
  orange: sculptOrange,
  olive: sculptOlive,
  mango: sculptMango,
};

/** Each species is grown twice from different seeds, so neighbours are never twins. */
export const VARIANTS = 2;
const cache = new Map<string, THREE.BufferGeometry>();

export function treeGeometry(type: TreeType, variant: number, detail: number): THREE.BufferGeometry {
  const key = `${type}:${variant}:${detail}`;
  let geometry = cache.get(key);
  if (!geometry) {
    geometry = SCULPTORS[type](101 + variant * 57 + type.length * 13, detail);
    cache.set(key, geometry);
  }
  return geometry;
}

export function wildPalmGeometry(): THREE.BufferGeometry {
  let geometry = cache.get("wild");
  if (!geometry) cache.set("wild", (geometry = sculptPalm(7, 0.1, true)));
  return geometry;
}

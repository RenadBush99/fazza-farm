import * as THREE from "three";

/** One sun for the whole world: low, warm, and slightly behind the garden so leaves glow. */
export const SUN_DIRECTION = new THREE.Vector3(-0.62, 0.56, -0.34).normalize();
export const SUN_COLOR = "#ffcf8c";
export const HAZE = "#f1d7a3";

/** Uniforms shared by every living thing, updated once per frame. */
export const shared = {
  uTime: { value: 0 },
  uWind: { value: 1 },
  uSun: { value: SUN_DIRECTION },
};

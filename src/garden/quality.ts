export type Quality = {
  name: "high" | "medium" | "low";
  detail: number;
  grass: number;
  dpr: number;
  shadowSize: number;
  terrain: number;
  wildPalms: number;
  antialias: boolean;
};

export const QUALITY: Record<Quality["name"], Quality> = {
  high: { name: "high", detail: 1, grass: 44000, dpr: 2, shadowSize: 4096, terrain: 190, wildPalms: 150, antialias: true },
  medium: { name: "medium", detail: 0.5, grass: 15000, dpr: 2, shadowSize: 2048, terrain: 120, wildPalms: 64, antialias: true },
  low: { name: "low", detail: 0.25, grass: 7000, dpr: 1.5, shadowSize: 1024, terrain: 90, wildPalms: 50, antialias: false },
};

/** Chosen once from the device; frame-rate adaptation (Adaptive.tsx) refines it live. */
export function detectQuality(): Quality {
  const forced = new URLSearchParams(window.location.search).get("quality");
  if (forced && forced in QUALITY) return QUALITY[forced as Quality["name"]];
  const touch = window.matchMedia("(pointer: coarse)").matches;
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
  const cores = navigator.hardwareConcurrency ?? 4;
  if (memory <= 2 || cores <= 2) return QUALITY.low;
  if (touch || memory <= 4) return QUALITY.medium;
  return QUALITY.high;
}

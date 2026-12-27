"use client";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { bougainvillea, FLOWER_KINDS, flowerClump, reeds, shrub, waterLilies } from "../flora";
import { buildFurniture } from "../furniture";
import { createLivingMaterial } from "../materials";
import { ARCADE, BENCHES, heightAt, lushness, pathDistance, plantingSpots, PLAZA_RADIUS, POND, pondDistance, pondRadiusAt, SIGN, WATER_LEVEL, WELL, falajDistance } from "../plan";
import type { Quality } from "../quality";
import { between, createRng } from "../random";
import { wildPalmGeometry } from "../trees";
import type { GardenTree } from "../types";

type Placement = { x: number; y?: number; z: number; s: number; r: number };

export function Instances({ geometry, material, items, shadow = true }: { geometry: THREE.BufferGeometry; material: THREE.Material; items: Placement[]; shadow?: boolean }) {
  const mesh = useMemo(() => {
    const m = new THREE.InstancedMesh(geometry, material, Math.max(1, items.length));
    const o = new THREE.Object3D();
    items.forEach((p, i) => {
      o.position.set(p.x, p.y ?? heightAt(p.x, p.z), p.z);
      o.rotation.y = p.r;
      o.scale.setScalar(p.s);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.count = items.length;
    m.castShadow = shadow;
    m.receiveShadow = true;
    m.computeBoundingSphere();
    return m;
  }, [geometry, material, items, shadow]);
  useEffect(() => () => void mesh.dispose(), [mesh]);
  return <primitive object={mesh} />;
}

/** Built once; the parts of the garden every farm shares. */
export function Furniture() {
  const { stone, leafy, geometry, vine, lilies } = useMemo(
    () => ({
      stone: createLivingMaterial(),
      leafy: createLivingMaterial({ side: THREE.DoubleSide }),
      geometry: buildFurniture(),
      vine: bougainvillea(ARCADE.width, ARCADE.height, ARCADE.depth),
      lilies: waterLilies(),
    }),
    [],
  );
  return (
    <>
      <mesh geometry={geometry} material={stone} castShadow receiveShadow />
      <mesh geometry={vine} material={leafy} position={[ARCADE.x, heightAt(ARCADE.x, ARCADE.z), ARCADE.z]} castShadow receiveShadow />
      <mesh geometry={lilies} material={leafy} position={[POND.x, WATER_LEVEL, POND.z]} receiveShadow />
    </>
  );
}

/**
 * Flowers and shrubs. The beds fill in as gifts arrive: an empty farm is calm
 * and green, a loved one is in full bloom.
 */
export function Beds({ bloom, quality }: { bloom: number; quality: Quality }) {
  const kit = useMemo(
    () => ({
      material: createLivingMaterial({ side: THREE.DoubleSide }),
      flowers: FLOWER_KINDS.map(flowerClump),
      shrubs: (["rose", "jasmine", "myrtle"] as const).map(shrub),
      reeds: reeds(),
    }),
    [],
  );

  const plan = useMemo(() => {
    const rng = createRng(88);
    const flowers: Placement[][] = FLOWER_KINDS.map(() => []);
    const shrubs: Placement[][] = [[], [], []];
    const spots = plantingSpots();
    const clear = (x: number, z: number, gap: number) =>
      pondDistance(x, z) > 0.45 && falajDistance(x, z) > 0.35 && Math.hypot(x - WELL.x, z - WELL.z) > 1.5 &&
      !BENCHES.some((b) => Math.hypot(b.x - x, b.z - z) < 1.25) &&
      !(Math.abs(x - SIGN.x) < 1.7 && z > SIGN.z - 0.2 && z < SIGN.z + 2.2) &&
      !(Math.abs(x) < ARCADE.width / 2 + 0.3 && Math.abs(z - ARCADE.z) < 0.9) &&
      !spots.some((s) => Math.hypot(s.x - x, s.z - z) < gap);

    // Shrubs anchor the plaza corners, the arcade and bends in the paths
    const anchors: [number, number, number][] = [
      [-3.9, 3.0, 0], [3.9, 3.2, 1], [-4.2, -2.6, 2], [3.2, -4.1, 0], [-4.4, 2.1, 1], [4.7, 2.5, 0],
      [-6.6, -17.6, 0], [6.6, -17.6, 0], [-7.4, -18.2, 1], [-1.85, -17.3, 1], [1.85, -17.3, 1], [-2.6, 9.4, 0], [2.8, 9.3, 1], [-5.4, 14.2, 0], [-1.9, 15.6, 1], [2.9, 17.9, 0], [3.5, 18.6, 1],
    ];
    for (const [x, z, k] of anchors) shrubs[k].push({ x, z, s: between(rng, 0.85, 1.25), r: rng() * 6 });
    for (let i = 0; i < 260 && shrubs.flat().length < 74; i++) {
      const a = rng() * 6.283;
      const r = between(rng, 6, 37);
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      const d = pathDistance(x, z);
      if (d < 0.75 || d > 2.4 || !clear(x, z, 1.5)) continue;
      shrubs[Math.floor(rng() * 3)].push({ x, z, s: between(rng, 0.6, 1.1), r: rng() * 6 });
    }

    // Drifts: many clumps of one flower together, hugging the path edges
    for (let i = 0; i < 900; i++) {
      const a = rng() * 6.283;
      const r = Math.sqrt(rng()) * 36;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      const d = pathDistance(x, z);
      const wild = rng() < 0.12;
      if (d < 0.35 || (d > 1.3 && !wild) || Math.hypot(x, z) < PLAZA_RADIUS + 0.3) continue;
      const kind = Math.floor(rng() * 4);
      const n = 4 + Math.floor(rng() * 6);
      for (let k = 0; k < n; k++) {
        const px = x + (rng() - 0.5) * 2.1;
        const pz = z + (rng() - 0.5) * 2.1;
        if (pathDistance(px, pz) < 0.22 || lushness(px, pz) < 0.5 || !clear(px, pz, 0.55)) continue;
        flowers[kind].push({ x: px, z: pz, s: between(rng, 0.85, 1.35), r: rng() * 6 });
      }
    }
    const bank: Placement[] = [];
    for (const a of [0.4, 0.62, 0.8, 2.2, 2.45, 4.6, 4.8, 5.0, 5.7]) {
      const r = pondRadiusAt(a) - 0.12;
      bank.push({ x: POND.x + Math.cos(a) * r, y: WATER_LEVEL, z: POND.z + Math.sin(a) * r, s: between(rng, 0.8, 1.15), r: rng() * 6 });
    }
    return { flowers, shrubs, bank };
  }, []);

  const share = (0.3 + 0.7 * bloom) * (quality.name === "high" ? 1 : quality.name === "medium" ? 0.34 : 0.2);
  const shown = useMemo(
    () => ({
      flowers: plan.flowers.map((f) => f.slice(0, Math.min(620, Math.ceil(Math.min(f.length, 620) * share)))),
      shrubs: plan.shrubs.map((s) => s.slice(0, Math.max(8, Math.ceil(s.length * (0.45 + 0.55 * bloom))))),
    }),
    [plan, share, bloom],
  );

  return (
    <>
      {shown.flowers.map((items, i) => <Instances key={`f${i}`} geometry={kit.flowers[i]} material={kit.material} items={items} shadow={false} />)}
      {shown.shrubs.map((items, i) => <Instances key={`s${i}`} geometry={kit.shrubs[i]} material={kit.material} items={items} />)}
      <Instances geometry={kit.reeds} material={kit.material} items={plan.bank} />
    </>
  );
}

/** The wild oasis beyond the garden wall. It steps back as the planted garden expands. */
export function WildGrove({ count, trees }: { count: number; trees: GardenTree[] }) {
  const material = useMemo(() => createLivingMaterial({ side: THREE.DoubleSide }), []);
  const geometry = useMemo(wildPalmGeometry, []);
  const all = useMemo(() => {
    const rng = createRng(515);
    const out: Placement[] = [];
    for (let i = 0; i < 4000 && out.length < count; i++) {
      const a = rng() * 6.283;
      const r = 39 + Math.pow(rng(), 1.5) * 52;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      if (z > 30 && Math.abs(x) < 15) continue; // keep the visitor's approach open
      if (pathDistance(x, z) < 1.6 || out.some((o) => Math.hypot(o.x - x, o.z - z) < 3)) continue;
      out.push({ x, z, s: between(rng, 0.8, 1.45), r: rng() * 6.283 });
    }
    return out;
  }, [count]);
  const items = useMemo(() => all.filter((p) => !trees.some((t) => Math.hypot(t.x - p.x, t.z - p.z) < 4)), [all, trees]);
  return <Instances geometry={geometry} material={material} items={items} shadow={false} />;
}

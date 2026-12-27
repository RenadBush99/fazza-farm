"use client";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { createGrowingDepthMaterial, createLivingMaterial } from "../materials";
import { heightAt } from "../plan";
import { hashString } from "../random";
import { TREE_TYPES, type TreeType } from "../species";
import { treeGeometry, VARIANTS } from "../trees";
import type { GardenTree } from "../types";

const DAY = 86_400_000;

/** Gifts really do grow: a new tree is young and reaches full size over a month. */
export function treeScale(tree: GardenTree, now = Date.now()): number {
  const age = Math.max(0, now - new Date(tree.createdAt).getTime()) / DAY;
  const maturity = 1 - Math.pow(1 - Math.min(1, age / 30), 2);
  const character = 0.93 + ((hashString(tree.id) % 100) / 100) * 0.16;
  return character * (0.76 + 0.24 * maturity);
}

const variantOf = (tree: GardenTree) => (hashString(tree.id) >>> 8) % VARIANTS;

/** Same species, same variant: one draw call however many there are. */
export function Orchard({ trees, detail, hiddenId }: { trees: GardenTree[]; detail: number; hiddenId?: string }) {
  const material = useMemo(() => createLivingMaterial({ side: THREE.DoubleSide }), []);
  const groups = useMemo(() => {
    const map = new Map<string, { type: TreeType; variant: number; trees: GardenTree[] }>();
    for (const t of trees) {
      if (t.id === hiddenId) continue;
      const variant = variantOf(t);
      const key = `${t.type}${variant}`;
      if (!map.has(key)) map.set(key, { type: t.type, variant, trees: [] });
      map.get(key)!.trees.push(t);
    }
    return [...map.entries()];
  }, [trees, hiddenId]);
  return groups.map(([key, g]) => <Species key={key} {...g} detail={detail} material={material} />);
}

function Species({ type, variant, trees, detail, material }: { type: TreeType; variant: number; trees: GardenTree[]; detail: number; material: THREE.Material }) {
  const mesh = useMemo(() => {
    const m = new THREE.InstancedMesh(treeGeometry(type, variant, detail), material, trees.length);
    const o = new THREE.Object3D();
    const tint = new THREE.Color();
    trees.forEach((t, i) => {
      const h = hashString(t.id);
      o.position.set(t.x, heightAt(t.x, t.z), t.z);
      o.rotation.set((((h >>> 4) % 10) - 5) * 0.004, t.rotation, (((h >>> 12) % 10) - 5) * 0.004);
      o.scale.setScalar(treeScale(t));
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      const k = 0.93 + ((h >>> 16) % 100) / 700;
      m.setColorAt(i, tint.setRGB(k * (1 + (((h >>> 20) % 10) - 5) * 0.008), k, k * 0.98));
    });
    m.castShadow = m.receiveShadow = true;
    m.computeBoundingSphere();
    return m;
  }, [type, variant, trees, detail, material]);
  useEffect(() => () => void mesh.dispose(), [mesh]);
  return <primitive object={mesh} />;
}

/**
 * A single tree that grows out of the ground on cue. Used for previews (it
 * springs up each time another species is chosen) and for the planting itself.
 */
export function GrowingTree({ tree, detail, seconds, delay = 0, spin = false, onGrown }: { tree: GardenTree; detail: number; seconds: number; delay?: number; spin?: boolean; onGrown?: () => void }) {
  const kit = useMemo(() => {
    const grow = { value: 0 };
    return { grow, material: createLivingMaterial({ growing: grow, side: THREE.DoubleSide }), depth: createGrowingDepthMaterial(grow) };
  }, []);
  const group = useRef<THREE.Group>(null);
  const clock = useRef(0);
  const done = useRef(false);
  useEffect(() => {
    clock.current = -delay;
    done.current = false;
    kit.grow.value = 0;
  }, [tree.type, tree.x, tree.z, delay, kit]);
  useFrame((_, dt) => {
    clock.current += Math.min(dt, 0.05);
    kit.grow.value = THREE.MathUtils.clamp(clock.current / seconds, 0, 1) * 1.04;
    if (spin && group.current) group.current.rotation.y += dt * 0.22;
    if (clock.current >= seconds && !done.current) {
      done.current = true;
      onGrown?.();
    }
  });
  return (
    <group ref={group} position={[tree.x, heightAt(tree.x, tree.z), tree.z]} rotation-y={tree.rotation} scale={treeScale(tree)}>
      <mesh geometry={treeGeometry(tree.type, variantOf(tree), detail)} material={kit.material} customDepthMaterial={kit.depth} castShadow receiveShadow frustumCulled={false} />
    </group>
  );
}

/** Build every species during idle time so the first preview is instant. */
export function warmTrees(detail: number) {
  let i = 0;
  const step = () => {
    treeGeometry(TREE_TYPES[i++], 0, detail);
    if (i < TREE_TYPES.length) setTimeout(step, 60);
  };
  setTimeout(step, 1500);
}

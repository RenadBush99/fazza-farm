"use client";
import { useFrame, useThree } from "@react-three/fiber";
import CameraControls from "camera-controls";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { GARDEN_LIMIT, heightAt } from "../plan";
import { SPECIES } from "../species";
import { useGarden, type View } from "../store";
import type { GardenTree } from "../types";
import { treeScale } from "./Trees";

CameraControls.install({ THREE });

const TAU = Math.PI * 2;

type Occluder = Pick<GardenTree, "x" | "z" | "type">;

/** Look for the side of a tree with the clearest line of sight, close to where we already stand. */
function clearestAngle(x: number, z: number, distance: number, others: Occluder[], from: number): number {
  let best = from;
  let bestCost = Infinity;
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * TAU;
    const dx = Math.sin(a);
    const dz = Math.cos(a);
    let cost = 0;
    for (const o of others) {
      const ox = o.x - x;
      const oz = o.z - z;
      const along = ox * dx + oz * dz;
      if (along < 0.4 || along > distance + 2.5) continue;
      const lateral = Math.abs(ox * dz - oz * dx);
      const r = SPECIES[o.type].canopyR + 0.5;
      if (lateral < r) cost += 3 * (1 - lateral / r) + 0.6;
    }
    const turn = Math.abs(Math.atan2(Math.sin(a - from), Math.cos(a - from)));
    cost += turn * 0.42 + (1 - dz) * 0.3; // favour short moves and the southern, sun-raked view
    if (cost < bestCost) {
      bestCost = cost;
      best = a;
    }
  }
  return best;
}

/** Portrait screens stand further back and look a little higher. */
export function landingPose(aspect: number) {
  return aspect < 0.8
    ? { from: [4.2, 7.4, 31.5] as const, to: [0.2, 3.3, 0] as const }
    : { from: [6.2, 6.1, 28.5] as const, to: [0.3, 4.3, 0] as const };
}

export function CameraRig({ still }: { still: boolean }) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const gl = useThree((s) => s.gl);
  const size = useThree((s) => s.size);
  const view = useGarden((s) => s.view);
  const gardenKey = useGarden((s) => s.garden.key);
  const controls = useMemo(() => new CameraControls(camera, gl.domElement), [camera, gl]);
  const time = useRef(0);
  const first = useRef(true);
  const shift = useRef({ x: 0, y: 0, tx: 0, ty: 0 });
  const orbit = useRef(0);

  useEffect(() => {
    controls.mouseButtons.left = CameraControls.ACTION.ROTATE;
    controls.mouseButtons.right = CameraControls.ACTION.TRUCK;
    controls.mouseButtons.wheel = CameraControls.ACTION.DOLLY;
    controls.touches.one = CameraControls.ACTION.TOUCH_ROTATE;
    controls.touches.two = CameraControls.ACTION.TOUCH_DOLLY_TRUCK;
    controls.touches.three = CameraControls.ACTION.NONE;
    controls.dollyToCursor = false;
    controls.minPolarAngle = 0.55;
    controls.maxPolarAngle = 1.5;
    controls.azimuthRotateSpeed = 0.55;
    controls.polarRotateSpeed = 0.45;
    controls.draggingSmoothTime = 0.16;
    controls.setBoundary(new THREE.Box3(new THREE.Vector3(-GARDEN_LIMIT, 0, -GARDEN_LIMIT), new THREE.Vector3(GARDEN_LIMIT, 6, GARDEN_LIMIT)));
    return () => controls.dispose();
  }, [controls]);

  const portrait = size.width / size.height < 0.8;

  useEffect(() => {
    camera.fov = portrait ? 46 : size.width / size.height < 1.3 ? 40 : 34;
    camera.updateProjectionMatrix();
  }, [camera, portrait, size]);

  useEffect(() => {
    const move = !first.current && !still;
    first.current = false;
    orbit.current = 0;
    const s = shift.current;
    s.tx = s.ty = 0;
    const others = useGarden.getState().garden.trees;

    const frame = (x: number, z: number, top: number, wide: number, pitch: number, room: { w: number; h: number }) => {
      const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      const aspect = size.width / size.height;
      const distance = Math.max(top / 2 / (half * room.h), wide / (half * aspect * room.w)) + wide * 0.5;
      const here = Math.atan2(camera.position.x - x, camera.position.z - z);
      const a = clearestAngle(x, z, distance, others.filter((o) => Math.hypot(o.x - x, o.z - z) > 0.5), here);
      const ground = heightAt(x, z);
      const y = ground + top * 0.5;
      const px = x + Math.sin(a) * distance * Math.cos(pitch);
      const pz = z + Math.cos(a) * distance * Math.cos(pitch);
      controls.setLookAt(px, Math.max(y + distance * Math.sin(pitch), heightAt(px, pz) + 1.1), pz, x, y, z, move);
    };

    const run = (v: View) => {
      controls.enabled = v.kind !== "landing" && v.kind !== "planting";
      controls.minDistance = 4;
      controls.maxDistance = 46;
      switch (v.kind) {
        case "landing": {
          controls.smoothTime = 1.1;
          const p = landingPose(size.width / size.height);
          controls.setLookAt(p.from[0], p.from[1], p.from[2], p.to[0], p.to[1], p.to[2], move);
          break;
        }
        case "explore": {
          controls.smoothTime = 0.95;
          if (portrait) controls.setLookAt(4.2, 9, 25, 0, 1.6, 0.8, move);
          else controls.setLookAt(6.2, 7.2, 23.5, 0, 1.6, 0.2, move);
          break;
        }
        case "tree":
        case "preview":
        case "planting": {
          const tree = v.kind === "tree" ? others.find((t) => t.id === v.id) : v.kind === "planting" ? v.tree : { ...v.spot, type: v.type };
          if (!tree) return;
          const sp = SPECIES[tree.type];
          const k = "createdAt" in tree ? treeScale(tree) : 0.85;
          controls.smoothTime = v.kind === "planting" ? 1.3 : 0.75;
          controls.maxDistance = 26;
          // Leave room for the panel: beside the tree on wide screens, below it on phones.
          const covered = v.kind === "tree" ? 0.38 : 0.43;
          if (portrait) s.ty = covered / 2;
          else s.tx = 0.15;
          const top = v.kind === "preview" ? Math.max(4.8, sp.height * k) : sp.height * k;
          frame(tree.x, tree.z, Math.max(3, top), Math.max(1.7, sp.canopyR * k), v.kind === "planting" ? 0.2 : 0.14, {
            w: portrait ? 0.74 : 0.5,
            h: portrait ? (1 - covered) * 0.74 : 0.72,
          });
          break;
        }
      }
    };
    run(view);
    if (!move) controls.update(0);
    // Trees arriving must not yank the camera, so they are read rather than watched.
  }, [view, gardenKey, controls, camera, size, portrait, still]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    time.current += dt;
    const kind = useGarden.getState().view.kind;
    if (!still) {
      if (kind === "landing") {
        // A slow breath from side to side
        controls.rotate(Math.cos(time.current * 0.11) * 0.0115 * dt, 0, true);
      } else if (kind === "planting") {
        orbit.current += dt;
        if (orbit.current > 1.5) controls.rotate(dt * 0.1, 0, true);
      }
    }
    controls.update(dt);

    const s = shift.current;
    const ease = still ? 1 : 1 - Math.exp(-dt * 3.2);
    s.x += (s.tx - s.x) * ease;
    s.y += (s.ty - s.y) * ease;
    if (Math.abs(s.x) + Math.abs(s.y) > 0.0005) camera.setViewOffset(size.width, size.height, s.x * size.width, s.y * size.height, size.width, size.height);
    else if (camera.view?.enabled) camera.clearViewOffset();
  });

  /* Arrow keys walk through the garden */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = useGarden.getState().view.kind;
      if (k === "landing" || k === "planting" || (e.target as HTMLElement).closest?.("input,textarea,button,a,[role=dialog]")) return;
      if (e.key === "ArrowUp") controls.forward(2.2, true);
      else if (e.key === "ArrowDown") controls.forward(-2.2, true);
      else if (e.key === "ArrowLeft") controls.rotate(-0.22, 0, true);
      else if (e.key === "ArrowRight") controls.rotate(0.22, 0, true);
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [controls]);

  /* Taps: a tree opens its dedication, open ground walks there */
  useEffect(() => {
    const el = gl.domElement;
    const ray = new THREE.Raycaster();
    const sphere = new THREE.Sphere();
    const hit = new THREE.Vector3();
    let down: { x: number; y: number; t: number; id: number } | null = null;

    const aim = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
    };
    const pick = (): GardenTree | null => {
      let found: GardenTree | null = null;
      let nearest = Infinity;
      for (const t of useGarden.getState().garden.trees) {
        const sp = SPECIES[t.type];
        const k = treeScale(t);
        const y = heightAt(t.x, t.z);
        // Canopy, then three beads down the trunk to the name marker
        const beads: [number, number][] = [[sp.canopyY * k, sp.canopyR * k * 0.92], [sp.canopyY * k * 0.55, 0.55], [sp.canopyY * k * 0.25, 0.55], [0.4, 0.6]];
        for (const [by, br] of beads) {
          sphere.set(hit.set(t.x, y + by, t.z), br);
          const p = ray.ray.intersectSphere(sphere, new THREE.Vector3());
          if (!p) continue;
          const d = p.distanceTo(ray.ray.origin);
          if (d > 1.5 && d < nearest) {
            nearest = d;
            found = t;
          }
        }
      }
      return found;
    };
    const pickable = () => ["explore", "tree"].includes(useGarden.getState().view.kind);
    const onDown = (e: PointerEvent) => {
      down = down ? null : { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId };
    };
    const onUp = (e: PointerEvent) => {
      const d = down;
      down = null;
      if (!d || d.id !== e.pointerId || e.button !== 0 || !pickable()) return;
      if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 9 || performance.now() - d.t > 500) return;
      aim(e);
      const tree = pick();
      const { view: v, setView } = useGarden.getState();
      if (tree) {
        if (v.kind !== "tree" || v.id !== tree.id) setView({ kind: "tree", id: tree.id });
      } else if (v.kind === "tree") setView({ kind: "explore" });
      else if (ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit) && hit.length() < 48) {
        controls.smoothTime = 0.8;
        controls.moveTo(hit.x, 1.7, hit.z, true);
      }
    };
    const onHover = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || e.buttons) return;
      if (!pickable()) return void (el.style.cursor = "");
      aim(e);
      el.style.cursor = pick() ? "pointer" : "grab";
    };
    const onCancel = () => (down = null);
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointermove", onHover);
    el.addEventListener("pointercancel", onCancel);
    return () => {
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointermove", onHover);
      el.removeEventListener("pointercancel", onCancel);
    };
  }, [camera, gl, controls]);

  return null;
}

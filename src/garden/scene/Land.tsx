"use client";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { HAZE, shared, SUN_COLOR, SUN_DIRECTION } from "../light";
import { createCascadeMaterial, createGrassMaterial, createGroundMaterial, createSkyMaterial, createWaterMaterial } from "../materials";
import { FALAJ, heightAt, lushness, pathDistance, POND, pondDistance, pondRadiusAt, WATER_LEVEL, falajDistance, WELL, ARCADE } from "../plan";
import type { Quality } from "../quality";
import { between, createRng } from "../random";

export function Sky() {
  const material = useMemo(createSkyMaterial, []);
  return (
    <mesh material={material} renderOrder={-10} frustumCulled={false}>
      <sphereGeometry args={[10, 32, 24]} />
    </mesh>
  );
}

/** Sun, sky light and haze. Shadows are drawn on demand: the sun never moves. */
export function Light({ size, reach, stamp, live }: { size: number; reach: number; stamp: unknown; /** Seconds of moving shadows after `stamp` changes. */ live: number }) {
  const light = useRef<THREE.DirectionalLight>(null);
  const gl = useThree((s) => s.gl);
  const frame = useRef(0);
  const remaining = useRef(0);

  useEffect(() => {
    remaining.current = live;
    const l = light.current!;
    const cam = l.shadow.camera;
    cam.left = cam.bottom = -reach;
    cam.right = cam.top = reach;
    cam.near = 1;
    cam.far = 190;
    cam.updateProjectionMatrix();
    l.shadow.needsUpdate = true;
    gl.shadowMap.needsUpdate = true;
    // Instanced meshes upload their matrices a frame later on some drivers.
    const id = setTimeout(() => {
      l.shadow.needsUpdate = true;
      gl.shadowMap.needsUpdate = true;
    }, 120);
    return () => clearTimeout(id);
  }, [gl, reach, stamp, live]);

  useFrame((_, dt) => {
    shared.uTime.value += Math.min(dt, 0.1);
    if (remaining.current <= 0) return;
    remaining.current -= Math.min(dt, 0.05);
    if (light.current && (frame.current++ % 3 === 0 || remaining.current <= 0)) {
      light.current.shadow.needsUpdate = true;
      gl.shadowMap.needsUpdate = true;
    }
  });

  return (
    <>
      <fog attach="fog" args={[HAZE, 36, 160]} />
      <hemisphereLight args={["#d5e2dc", "#9a8348", 1.3]} />
      <directionalLight
        ref={light}
        color={SUN_COLOR}
        intensity={5.2}
        position={SUN_DIRECTION.clone().multiplyScalar(95)}
        castShadow
        shadow-mapSize={[size, size]}
        shadow-bias={-0.0006}
        shadow-normalBias={0.06}
        shadow-autoUpdate={false}
      />
      <directionalLight color="#f3dfb8" intensity={0.62} position={[14, 16, 40]} />
    </>
  );
}

export function Ground({ segments }: { segments: number }) {
  const geometry = useMemo(() => {
    const g = new THREE.PlaneGeometry(2, 2, segments, segments);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    const warp = (u: number) => u * (0.3 + 0.7 * u * u) * 150; // dense near the plaza, coarse in the dunes
    for (let i = 0; i < p.count; i++) {
      const x = warp(p.getX(i));
      const z = warp(p.getZ(i));
      p.setXYZ(i, x, heightAt(x, z), z);
    }
    g.computeVertexNormals();
    return g;
  }, [segments]);
  const material = useMemo(createGroundMaterial, []);
  return <mesh geometry={geometry} material={material} receiveShadow />;
}

const CELL = 13;

export function Grass({ count }: { count: number }) {
  const material = useMemo(createGrassMaterial, []);
  const cells = useMemo(() => {
    const blade = tuft();
    const rng = createRng(2024);
    const buckets = new Map<string, { place: number[]; shape: number[]; cx: number; cz: number }>();
    let made = 0;
    for (let tries = 0; made < count && tries < count * 6; tries++) {
      const r = Math.pow(rng(), 0.62) * 47;
      const a = rng() * 6.2832;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      const edge = pathDistance(x, z);
      if (edge < 0.04 || (edge < 0.3 && rng() < 0.45)) continue;
      if (pondDistance(x, z) < 0.4 || falajDistance(x, z) < 0.12 || Math.hypot(x - WELL.x, z - WELL.z) < 1.15) continue;
      if (Math.abs(x) < ARCADE.width / 2 + 0.1 && Math.abs(z - ARCADE.z) < 0.6) continue;
      if (rng() > lushness(x, z)) continue;
      const i = Math.floor(x / CELL);
      const j = Math.floor(z / CELL);
      const key = `${i}:${j}`;
      let b = buckets.get(key);
      if (!b) buckets.set(key, (b = { place: [], shape: [], cx: (i + 0.5) * CELL, cz: (j + 0.5) * CELL }));
      b.place.push(x, heightAt(x, z) - 0.02, z, rng() * 6.2832);
      b.shape.push(between(rng, 0.16, 0.34) * (edge < 0.6 ? 0.8 : 1) * (rng() < 0.06 ? 1.6 : 1), between(rng, 0.84, 1.16));
      made++;
    }
    return [...buckets.values()].map((b) => {
      const g = new THREE.InstancedBufferGeometry();
      g.index = blade.index;
      g.setAttribute("position", blade.attributes.position);
      g.setAttribute("normal", blade.attributes.normal);
      g.setAttribute("iPlace", new THREE.InstancedBufferAttribute(new Float32Array(b.place), 4));
      g.setAttribute("iShape", new THREE.InstancedBufferAttribute(new Float32Array(b.shape), 2));
      g.instanceCount = b.shape.length / 2;
      g.boundingSphere = new THREE.Sphere(new THREE.Vector3(b.cx, 0.5, b.cz), CELL * 0.8);
      return { geometry: g, total: g.instanceCount, centre: g.boundingSphere.center };
    });
  }, [count]);

  // Blades are stored in random order, so drawing a prefix simply thins the far lawn.
  const tick = useRef(0);
  useFrame(({ camera }) => {
    if (tick.current++ % 12) return;
    for (const c of cells) {
      const d = camera.position.distanceTo(c.centre);
      c.geometry.instanceCount = Math.ceil(c.total * THREE.MathUtils.clamp(1.35 - d / 70, 0.3, 1));
    }
  });

  return cells.map((c, i) => <mesh key={i} geometry={c.geometry} material={material} receiveShadow />);
}

/** Five curved blades sharing one root. */
function tuft() {
  const pos: number[] = [];
  const nor: number[] = [];
  const idx: number[] = [];
  const rng = createRng(3);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * 6.283 + rng();
    const ox = Math.cos(a) * 0.11;
    const oz = Math.sin(a) * 0.11;
    const w = 0.021;
    const wx = -Math.sin(a + 0.6) * w;
    const wz = Math.cos(a + 0.6) * w;
    const lean = between(rng, 0.03, 0.13);
    const h = between(rng, 0.72, 1);
    const at = (t: number, s: number) => pos.push(ox + Math.cos(a) * lean * t * t + wx * s, h * t, oz + Math.sin(a) * lean * t * t + wz * s);
    const b = pos.length / 3;
    at(0, -1); at(0, 1); at(0.55, -0.8); at(0.55, 0.8); at(1, 0);
    for (let k = 0; k < 5; k++) nor.push(0, 1, 0);
    idx.push(b, b + 1, b + 2, b + 2, b + 1, b + 3, b + 2, b + 3, b + 4);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
}

export function Water() {
  const parts = useMemo(() => {
    const shape = new THREE.Shape();
    for (let i = 0; i <= 64; i++) {
      const a = (i / 64) * Math.PI * 2;
      const r = pondRadiusAt(a) + 0.25;
      if (i === 0) shape.moveTo(Math.cos(a) * r, -Math.sin(a) * r);
      else shape.lineTo(Math.cos(a) * r, -Math.sin(a) * r);
    }
    const cascade = (rIn: number, yIn: number, rOut: number, yOut: number) => {
      const pts: THREE.Vector2[] = [];
      for (let i = 0; i <= 8; i++) {
        const t = i / 8;
        pts.push(new THREE.Vector2(rIn + (rOut - rIn) * Math.sqrt(t), yIn + (yOut - yIn) * t * t + 0.03 * Math.sin(t * 3)));
      }
      return new THREE.LatheGeometry(pts, 28);
    };
    return {
      pond: new THREE.ShapeGeometry(shape),
      pondMaterial: createWaterMaterial({ deep: "#1f3f33", shallow: "#7f9468", pond: true }),
      basinMaterial: createWaterMaterial({ deep: "#3f6d5c", shallow: "#6c9079", flow: [0.05, 0.04] }),
      channelMaterial: createWaterMaterial({ deep: "#47705c", shallow: "#7f9f80", flow: [-0.11, 0.045] }),
      sheet: createCascadeMaterial(),
      upper: cascade(0.4, 1.86, 0.58, 1.3),
      lower: cascade(0.8, 1.34, 1.08, 0.5),
      jet: cascade(0.02, 2.36, 0.24, 1.84),
    };
  }, []);
  const length = Math.hypot(FALAJ.to.x - FALAJ.from.x, FALAJ.to.z - FALAJ.from.z) + 2;
  const angle = Math.atan2(FALAJ.to.z - FALAJ.from.z, FALAJ.to.x - FALAJ.from.x);
  const y = heightAt(0, 0);
  return (
    <>
      <mesh geometry={parts.pond} material={parts.pondMaterial} position={[POND.x, WATER_LEVEL, POND.z]} rotation-x={-Math.PI / 2} />
      <mesh material={parts.channelMaterial} position={[(FALAJ.from.x + FALAJ.to.x) / 2 - 0.1, 0.13, (FALAJ.from.z + FALAJ.to.z) / 2]} rotation={[-Math.PI / 2, 0, -angle]}>
        <planeGeometry args={[length, 0.5]} />
      </mesh>
      <group position-y={y}>
        <mesh material={parts.basinMaterial} position-y={0.5} rotation-x={-Math.PI / 2}><circleGeometry args={[1.34, 8, 0]} /></mesh>
        <mesh material={parts.basinMaterial} position-y={1.31} rotation-x={-Math.PI / 2}><circleGeometry args={[0.76, 24]} /></mesh>
        <mesh material={parts.basinMaterial} position-y={1.84} rotation-x={-Math.PI / 2}><circleGeometry args={[0.38, 20]} /></mesh>
        <mesh geometry={parts.upper} material={parts.sheet} renderOrder={2} />
        <mesh geometry={parts.lower} material={parts.sheet} renderOrder={2} />
        <mesh geometry={parts.jet} material={parts.sheet} renderOrder={2} />
      </group>
    </>
  );
}

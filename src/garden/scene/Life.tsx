"use client";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { shared } from "../light";
import { heightAt } from "../plan";
import { between, createRng } from "../random";

/** Golden pollen drifting through the light. */
export function Pollen({ count }: { count: number }) {
  const { geometry, material } = useMemo(() => {
    const rng = createRng(6);
    const pos = new Float32Array(count * 3);
    const seed = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const r = Math.sqrt(rng()) * 30;
      const a = rng() * 6.283;
      pos.set([Math.cos(a) * r, between(rng, 0.4, 7), Math.sin(a) * r], i * 3);
      seed[i] = rng();
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geometry.setAttribute("seed", new THREE.BufferAttribute(seed, 1));
    const material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { ...shared },
      vertexShader: /* glsl */ `
        attribute float seed;
        uniform float uTime;
        varying float vA;
        void main() {
          vec3 p = position;
          float t = uTime * (0.12 + seed * 0.12) + seed * 40.0;
          p += vec3(sin(t) * 1.6, sin(t * 0.7 + seed * 9.0) * 0.7, cos(t * 0.8) * 1.6);
          vec4 v = viewMatrix * vec4(p, 1.0);
          vA = (0.35 + 0.65 * pow(0.5 + 0.5 * sin(uTime * 0.9 + seed * 60.0), 3.0)) * smoothstep(1.5, 5.0, -v.z);
          gl_Position = projectionMatrix * v;
          gl_PointSize = clamp((26.0 + seed * 34.0) / -v.z, 1.2, 14.0);
        }`,
      fragmentShader: /* glsl */ `
        varying float vA;
        void main() {
          float d = length(gl_PointCoord - 0.5) * 2.0;
          gl_FragColor = vec4(vec3(1.0, 0.83, 0.48) * exp(-d * d * 4.0) * vA * 0.75 * step(d, 1.0), 1.0);
        }`,
    });
    return { geometry, material };
  }, [count]);
  return <points geometry={geometry} material={material} frustumCulled={false} />;
}

/** Butterflies wandering between the flower beds. */
export function Butterflies({ count }: { count: number }) {
  const { mesh } = useMemo(() => {
    // Two wings, each a fan with a scalloped edge; x is distance from the body
    const pos: number[] = [];
    const idx: number[] = [];
    const rim: [number, number][] = [[0, 0.1], [0.35, 0.95], [0.85, 0.9], [0.95, 0.45], [0.55, 0.08], [0.72, -0.35], [0.45, -0.72], [0.08, -0.35]];
    for (const side of [-1, 1]) {
      const b = pos.length / 3;
      for (const [x, y] of rim) pos.push(x * side, 0, y);
      for (let i = 1; i < rim.length - 1; i++) idx.push(b, b + i, b + i + 1);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geometry.setIndex(idx);
    const rng = createRng(44);
    const home = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) {
      const a = rng() * 6.283;
      const r = between(rng, 4, 17);
      home.set([Math.cos(a) * r, between(rng, 0.7, 2.1), Math.sin(a) * r, rng()], i * 4);
    }
    geometry.setAttribute("home", new THREE.InstancedBufferAttribute(home, 4));
    const material = new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      uniforms: { ...shared },
      vertexShader: /* glsl */ `
        attribute vec4 home;
        uniform float uTime;
        varying vec3 vC;
        varying vec2 vP;
        vec3 wander(float t) { return vec3(sin(t) * 2.4 + sin(t * 2.3) * 0.7, sin(t * 3.1) * 0.35, cos(t * 0.8) * 2.4 + cos(t * 1.9) * 0.6); }
        void main() {
          float t = uTime * (0.28 + home.w * 0.16) + home.w * 50.0;
          vec3 here = wander(t);
          vec3 dir = normalize(wander(t + 0.05) - here);
          float flap = sin(uTime * (13.0 + home.w * 5.0) + home.w * 30.0) * 0.95 + 0.25;
          vec3 p = position * 0.115;
          p.y = abs(p.x) * sin(flap);
          p.x *= cos(flap);
          vec3 f = normalize(vec3(dir.x, 0.0, dir.z));
          vec3 side = vec3(f.z, 0.0, -f.x);
          vec3 w = home.xyz + here + side * p.x + vec3(0.0, p.y, 0.0) + f * p.z;
          vC = home.w < 0.35 ? vec3(0.98, 0.93, 0.80) : home.w < 0.7 ? vec3(0.95, 0.66, 0.25) : vec3(0.90, 0.80, 0.42);
          vP = position.xz;
          gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        varying vec3 vC;
        varying vec2 vP;
        void main() {
          float edge = smoothstep(0.72, 1.12, length(vP * vec2(1.0, 0.95)));
          gl_FragColor = vec4(mix(vC, vec3(0.30, 0.18, 0.09), edge * 0.75), 1.0);
        }`,
    });
    const mesh = new THREE.InstancedMesh(geometry, material, count);
    mesh.frustumCulled = false;
    return { mesh };
  }, [count]);
  return <primitive object={mesh} />;
}

/** A few birds circling far above the grove. */
export function Birds() {
  const mesh = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0.12, 0, 0, -0.16, 0.55, 0, -0.04, 1.15, 0, -0.26, 0, 0, 0.12, 0, 0, -0.16, -0.55, 0, -0.04, -1.15, 0, -0.26], 3));
    g.setIndex([0, 1, 2, 2, 1, 3, 4, 6, 5, 6, 7, 5]);
    const rng = createRng(3);
    const n = 11;
    g.setAttribute("seed", new THREE.InstancedBufferAttribute(Float32Array.from({ length: n * 3 }, () => rng()), 3));
    const m = new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      transparent: true,
      uniforms: { ...shared },
      vertexShader: /* glsl */ `
        attribute vec3 seed;
        uniform float uTime;
        void main() {
          float a = -uTime * 0.045 + seed.x * 0.85 + 3.6;
          float r = 46.0 + seed.y * 14.0;
          float flap = sin(uTime * 4.6 + seed.z * 30.0) * smoothstep(-0.2, 0.5, sin(uTime * 0.6 + seed.z * 9.0));
          vec3 p = position * 0.85;
          p.y += abs(position.x) * flap * 0.42 + abs(position.x) * 0.1;
          vec3 f = vec3(sin(a), 0.0, -cos(a));
          vec3 side = vec3(f.z, 0.0, -f.x);
          vec3 w = vec3(cos(a) * r, 19.0 + seed.z * 5.0 + sin(uTime * 0.2 + seed.x * 6.0), sin(a) * r) + side * p.x + f * p.z + vec3(0.0, p.y, 0.0);
          gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
        }`,
      fragmentShader: "void main() { gl_FragColor = vec4(0.27, 0.24, 0.18, 0.72); }",
    });
    const i = new THREE.InstancedMesh(g, m, n);
    i.frustumCulled = false;
    return i;
  }, []);
  return <primitive object={mesh} />;
}

/** Soil thrown up, then petals and gold rising, at the moment of planting. */
export function PlantingBurst({ x, z }: { x: number; z: number }) {
  const start = useRef<number | null>(null);
  const { points, material } = useMemo(() => {
    const rng = createRng(Math.round(x * 100 + z));
    const n = 260;
    const dir = new Float32Array(n * 3);
    const info = new Float32Array(n * 3); // kind, delay, seed
    for (let i = 0; i < n; i++) {
      const a = rng() * 6.283;
      const kind = i < 70 ? 0 : i < 150 ? 1 : 2;
      const r = kind === 0 ? between(rng, 0.4, 1.5) : between(rng, 0.5, 2.4);
      dir.set([Math.cos(a) * r, kind === 0 ? between(rng, 1.6, 3.4) : between(rng, 1.5, 6.5), Math.sin(a) * r], i * 3);
      info.set([kind, kind === 0 ? rng() * 0.15 : 0.5 + rng() * 2.8, rng()], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(dir, 3));
    g.setAttribute("info", new THREE.BufferAttribute(info, 3));
    const material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uT: { value: 0 } },
      vertexShader: /* glsl */ `
        attribute vec3 info;
        uniform float uT;
        varying vec3 vI;
        varying float vA;
        void main() {
          float t = max(0.0, uT - info.y);
          vec3 p;
          if (info.x < 0.5) {
            p = vec3(position.x * min(t, 1.1) * 1.4, position.y * t - 4.9 * t * t, position.z * min(t, 1.1) * 1.4);
            p.y = max(p.y, 0.02);
            vA = 1.0 - smoothstep(1.3, 2.0, t);
          } else {
            float life = 2.6 + info.z * 1.6;
            float k = clamp(t / life, 0.0, 1.0);
            float swirl = k * 4.5 + info.z * 6.283;
            float e = 1.0 - pow(1.0 - k, 2.0);
            p = vec3(position.x * (0.25 + e) + cos(swirl) * 0.35, position.y * e, position.z * (0.25 + e) + sin(swirl) * 0.35);
            vA = smoothstep(0.0, 0.12, k) * (1.0 - smoothstep(0.6, 1.0, k)) * step(0.0001, t);
          }
          vI = info;
          vec4 v = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * v;
          gl_PointSize = (info.x < 0.5 ? 62.0 : info.x < 1.5 ? 75.0 : 82.0) * (0.6 + info.z * 0.8) * projectionMatrix[1][1] / -v.z;
        }`,
      fragmentShader: /* glsl */ `
        uniform float uT;
        varying vec3 vI;
        varying float vA;
        void main() {
          vec2 q = gl_PointCoord - 0.5;
          vec4 c;
          if (vI.x < 0.5) {
            if (length(q) > 0.42) discard;
            c = vec4(mix(vec3(0.30, 0.19, 0.11), vec3(0.47, 0.32, 0.19), vI.z), 1.0);
          } else if (vI.x < 1.5) {
            float a = uT * (1.0 + vI.z * 2.0) + vI.z * 20.0;
            q = mat2(cos(a), -sin(a), sin(a), cos(a)) * q;
            q.x *= 1.7 + sin(a * 1.7) * 0.6;
            if (length(q) > 0.4) discard;
            c = vec4(mix(vec3(1.0, 0.95, 0.86), vec3(0.96, 0.70, 0.68), vI.z), 0.95);
          } else {
            float d = length(q) * 2.0;
            c = vec4(1.0, 0.84, 0.45, exp(-d * d * 5.0) * 1.1);
          }
          gl_FragColor = vec4(c.rgb, c.a * vA);
        }`,
    });
    const points = new THREE.Points(g, material);
    points.frustumCulled = false;
    points.renderOrder = 5;
    return { points, material };
  }, [x, z]);
  useFrame((_, dt) => {
    start.current = (start.current ?? 0) + Math.min(dt, 0.05);
    material.uniforms.uT.value = start.current;
  });
  return <primitive object={points} position={[x, heightAt(x, z), z]} />;
}

/** Soft ring of light on the grass around the tree being looked at. */
export function Halo({ x, z, radius }: { x: number; z: number; radius: number }) {
  const { mesh, material } = useMemo(() => {
    const g = new THREE.PlaneGeometry(1, 1, 24, 24);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const px = p.getX(i) * radius * 2.6;
      const pz = p.getZ(i) * radius * 2.6;
      p.setXYZ(i, px, heightAt(x + px, z + pz) - heightAt(x, z) + 0.09, pz);
    }
    const material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { ...shared, uIn: { value: 0 } },
      vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: /* glsl */ `
        varying vec2 vUv;
        uniform float uTime, uIn;
        void main() {
          float d = length(vUv - 0.5) * 2.6;
          float k = (d - 1.0) * 13.0;
          float ring = exp(-k * k) * 0.5 + smoothstep(1.02, 0.55, d) * 0.1;
          gl_FragColor = vec4(1.0, 0.90, 0.66, ring * uIn * (0.88 + 0.12 * sin(uTime * 1.6)));
        }`,
    });
    return { mesh: new THREE.Mesh(g, material), material };
  }, [x, z, radius]);
  useFrame((_, dt) => {
    material.uniforms.uIn.value = Math.min(1, material.uniforms.uIn.value + dt * 1.4);
  });
  return <primitive object={mesh} position={[x, heightAt(x, z), z]} />;
}

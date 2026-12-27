"use client";
import { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { heightAt, SIGN } from "../plan";
import { hashString } from "../random";
import type { GardenTree } from "../types";

const INK = "#fbeccb";

function woodGrain(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, base: string, planks: number, seed: number) {
  ctx.fillStyle = base;
  ctx.fillRect(x, y, w, h);
  let r = seed;
  const rnd = () => ((r = (r * 16807 + 11) % 2147483647) / 2147483647);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  const lines = Math.round(h / 3.2);
  for (let i = 0; i < lines; i++) {
    const ly = y + rnd() * h;
    ctx.strokeStyle = rnd() > 0.45 ? `rgba(38,20,8,${0.08 + rnd() * 0.2})` : `rgba(255,220,160,${0.04 + rnd() * 0.1})`;
    ctx.lineWidth = 0.6 + (rnd() * h) / 190;
    ctx.beginPath();
    ctx.moveTo(x, ly);
    ctx.bezierCurveTo(x + w * 0.3, ly + (rnd() - 0.5) * h * 0.09, x + w * 0.6, ly + (rnd() - 0.5) * h * 0.09, x + w, ly + (rnd() - 0.5) * h * 0.05);
    ctx.stroke();
  }
  for (let i = 1; i < planks; i++) {
    ctx.fillStyle = "rgba(25,12,4,.62)";
    ctx.fillRect(x, y + (h * i) / planks - 2, w, 4);
    ctx.fillStyle = "rgba(255,225,170,.16)";
    ctx.fillRect(x, y + (h * i) / planks + 2, w, 2);
  }
  ctx.restore();
}

function carve(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, family: string, maxWidth: number) {
  ctx.direction = "rtl";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  let s = size;
  do ctx.font = `${s}px ${family}`;
  while (ctx.measureText(text).width > maxWidth && (s -= 2) > 10);
  ctx.fillStyle = "rgba(28,13,4,.75)";
  ctx.fillText(text, x, y + Math.max(1.5, s * 0.035));
  ctx.fillStyle = INK;
  ctx.fillText(text, x, y);
}

/** Canvas text needs the web fonts to have arrived first. */
function useFonts() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let alive = true;
    Promise.all([document.fonts.load("40px Rakkas", "مزرعة"), document.fonts.load("40px 'Aref Ruqaa'", "مزرعة")])
      .catch(() => undefined)
      .then(() => alive && setReady(true));
    return () => {
      alive = false;
    };
  }, []);
  return ready;
}

/** The wooden sign at the entrance carries the name of the farm. */
export function WelcomeSign({ title }: { title: string }) {
  const fonts = useFonts();
  const material = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 384;
    const ctx = c.getContext("2d")!;
    woodGrain(ctx, 0, 0, 1024, 384, "#7b5231", 3, 4242);
    if (fonts) {
      carve(ctx, title, 512, 182, 190, "Rakkas", 900);
      ctx.strokeStyle = "rgba(251,236,203,.75)";
      ctx.lineWidth = 5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(392, 318);
      ctx.quadraticCurveTo(512, 336, 632, 318);
      ctx.stroke();
      for (const side of [-1, 1])
        for (let i = 0; i < 3; i++) {
          ctx.save();
          ctx.translate(512 + side * (150 + i * 26), 316 - i * 4);
          ctx.rotate(side * -0.5);
          ctx.fillStyle = INK;
          ctx.beginPath();
          ctx.ellipse(0, 0, 13 - i * 2, 5, 0, 0, 7);
          ctx.fill();
          ctx.restore();
        }
    }
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    const face = new THREE.MeshStandardMaterial({ map, roughness: 0.85, emissive: "#ffffff", emissiveMap: map, emissiveIntensity: 0.16 });
    const edge = new THREE.MeshStandardMaterial({ color: "#5f3f26", roughness: 0.9 });
    return [edge, edge, edge, edge, face, edge];
  }, [fonts, title]);
  useEffect(() => () => material.forEach((m) => { m.map?.dispose(); m.dispose(); }), [material]);
  return (
    <mesh material={material} position={[SIGN.x, heightAt(SIGN.x, SIGN.z) + 1.12, SIGN.z + 0.06]} rotation-y={SIGN.angle} castShadow receiveShadow>
      <boxGeometry args={[2.9, 1.06, 0.09]} />
    </mesh>
  );
}

const COLS = 8;
const ROWS = 32;

/** A small carved marker at the foot of every tree: "من فلان". One texture, one draw call. */
export function Markers({ trees, hiddenId }: { trees: GardenTree[]; hiddenId?: string }) {
  const fonts = useFonts();
  const list = useMemo(() => trees.filter((t) => t.id !== hiddenId).slice(0, COLS * ROWS), [trees, hiddenId]);

  const mesh = useMemo(() => {
    const rows = Math.max(4, 2 ** Math.ceil(Math.log2(Math.ceil(Math.max(1, list.length) / COLS))));
    const c = document.createElement("canvas");
    c.width = 2048;
    c.height = rows * 96;
    const ctx = c.getContext("2d")!;
    const w = c.width / COLS;
    const h = 96;
    list.forEach((t, i) => {
      const x = (i % COLS) * w;
      const y = Math.floor(i / COLS) * h;
      woodGrain(ctx, x, y, w, h, ["#8a5f3a", "#7a5230", "#946941"][i % 3], 1, hashString(t.id));
      if (fonts) carve(ctx, t.sender, x + w / 2, y + h / 2 - 3, 50, "'Aref Ruqaa'", w - 30);
    });
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;

    const g = new THREE.BoxGeometry(0.86, 0.32, 0.045);
    g.translate(0, 0.42, 0);
    const material = new THREE.MeshStandardMaterial({ map, roughness: 0.9 });
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uGrid = { value: new THREE.Vector2(COLS, rows) };
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nattribute float iCell;\nuniform vec2 uGrid;")
        .replace("#include <uv_vertex>", "vMapUv = vec2((mod(iCell, uGrid.x) + uv.x) / uGrid.x, 1.0 - (floor(iCell / uGrid.x) + 1.0 - uv.y) / uGrid.y);");
    };
    g.setAttribute("iCell", new THREE.InstancedBufferAttribute(Float32Array.from(list, (_, i) => i), 1));
    const m = new THREE.InstancedMesh(g, material, Math.max(1, list.length));
    const o = new THREE.Object3D();
    list.forEach((t, i) => {
      const turn = ((hashString(t.id) % 100) / 100 - 0.5) * 0.7;
      const x = t.x + Math.sin(turn) * 1.05;
      const z = t.z + Math.cos(turn) * 1.05;
      o.position.set(x, heightAt(x, z), z);
      o.rotation.set(-0.12, turn, ((hashString(t.id) >>> 9) % 10 - 5) * 0.012, "YXZ");
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.count = list.length;
    m.castShadow = m.receiveShadow = true;
    m.computeBoundingSphere();
    return m;
  }, [list, fonts]);
  useEffect(
    () => () => {
      const m = mesh.material as THREE.MeshStandardMaterial;
      m.map?.dispose();
      m.dispose();
      mesh.geometry.dispose();
      mesh.dispose();
    },
    [mesh],
  );
  return <primitive object={mesh} />;
}

"use client";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Component, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import * as THREE from "three";
import { shared } from "../light";
import { detectQuality, type Quality } from "../quality";
import { SPECIES } from "../species";
import { useGarden } from "../store";
import { paintTreeShade } from "../textures";
import { CameraRig } from "./CameraRig";
import { WelcomeSign, Markers } from "./Labels";
import { Grass, Ground, Light, Sky, Water } from "./Land";
import { Birds, Butterflies, Halo, PlantingBurst, Pollen } from "./Life";
import { Beds, Furniture, WildGrove } from "./Planting";
import { GrowingTree, Orchard, treeScale, warmTrees } from "./Trees";

/** Seconds from the first handful of soil to the last ripe fruit. */
export const PLANTING_SECONDS = 5.2;

class Fallback extends Component<{ children: ReactNode; onFail: () => void }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFail();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export default function Garden() {
  const setFailed = useGarden((s) => s.setFailed);
  const [quality] = useState(detectQuality);
  const [still] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  useEffect(() => {
    shared.uWind.value = still ? 0.25 : 1;
  }, [still]);

  return (
    <Fallback onFail={setFailed}>
      <Canvas
        shadows="percentage"
        dpr={[1, quality.dpr]}
        camera={{ position: [6.2, 6.3, 28.5], fov: 34, near: 0.3, far: 260 }}
        gl={{ antialias: quality.antialias, powerPreference: "high-performance", stencil: false }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 0.92;
          gl.shadowMap.autoUpdate = false;
        }}
      >
        <World quality={quality} still={still} />
      </Canvas>
    </Fallback>
  );
}

function World({ quality, still }: { quality: Quality; still: boolean }) {
  const trees = useGarden((s) => s.garden.trees);
  const title = useGarden((s) => s.garden.title);
  const view = useGarden((s) => s.view);
  const [grassShare, setGrassShare] = useState(1);

  const planting = view.kind === "planting" ? view.tree : null;
  const preview = useMemo(
    () =>
      view.kind === "preview"
        ? { id: `preview-${view.type}`, type: view.type, x: view.spot.x, z: view.spot.z, rotation: 0.4, sender: "", message: "", createdAt: new Date(Date.now() - 9 * 86_400_000).toISOString() }
        : null,
    [view],
  );
  const focused = view.kind === "tree" ? trees.find((t) => t.id === view.id) : null;

  const lit = focused ?? preview;

  // Painted before children read the texture on this frame
  useMemo(() => {
    paintTreeShade(trees.map((t) => ({ x: t.x, z: t.z, r: SPECIES[t.type].canopyR * treeScale(t) * 1.25 })));
  }, [trees]);

  const reach = useMemo(() => Math.min(56, Math.max(27, ...trees.map((t) => Math.hypot(t.x, t.z) + 5))), [trees]);
  // A very full farm is seen as a grove, not leaf by leaf
  const detail = trees.length > 70 ? Math.min(quality.detail, 0.5) : quality.detail;
  const bloom = Math.min(1, trees.length / 28);
  const stamp = `${trees.length}:${trees[0]?.id}:${planting?.id}:${preview?.id}:${preview?.x}`;

  useEffect(() => warmTrees(quality.detail), [quality]);

  return (
    <>
      <Sky />
      <Light size={quality.shadowSize} reach={reach} stamp={stamp} live={still ? 0 : planting ? 7.5 : preview ? 1.8 : 0} />
      <Ground segments={quality.terrain} />
      <Grass count={Math.round(quality.grass * grassShare)} />
      <Water />
      <Furniture />
      <Beds bloom={bloom} quality={quality} />
      <WildGrove count={quality.wildPalms} trees={trees} />
      <Orchard trees={trees} detail={detail} hiddenId={planting?.id} />
      <Markers trees={trees} hiddenId={planting?.id} />
      <WelcomeSign title={title} />
      {preview && <GrowingTree key="preview" tree={preview} detail={quality.detail} seconds={still ? 0.01 : 1.15} delay={still ? 0 : 0.1} spin={!still} />}
      {planting && (
        <>
          <GrowingTree key={planting.id} tree={planting} detail={quality.detail} seconds={still ? 0.01 : PLANTING_SECONDS} delay={still ? 0 : 1.1} />
          {!still && <PlantingBurst x={planting.x} z={planting.z} />}
        </>
      )}
      {lit && <Halo x={lit.x} z={lit.z} radius={SPECIES[lit.type].canopyR * 0.85} />}
      <Pollen count={quality.name === "high" ? 260 : 120} />
      <Butterflies count={4 + Math.round(bloom * 12)} />
      <Birds />
      <CameraRig still={still} />
      <Conductor adapt={!new URLSearchParams(window.location.search).has("quality")} onThinGrass={() => setGrassShare(0.5)} />
    </>
  );
}

/** Reveals the garden once it has really drawn, then keeps the frame rate honest. */
function Conductor({ adapt, onThinGrass }: { adapt: boolean; onThinGrass: () => void }) {
  const setDpr = useThree((s) => s.setDpr);
  const gl = useThree((s) => s.gl);
  const frames = useRef(0);
  useEffect(() => {
    if (process.env.NODE_ENV === "development") Object.assign(window, { __gl: gl });
  }, [gl]);
  const window_ = useRef({ time: 0, count: 0, step: 0 });
  useFrame((_, dt) => {
    if (++frames.current === 3) useGarden.getState().setReady();
    if (!adapt || frames.current < 40 || dt > 0.4) return;
    const w = window_.current;
    w.time += dt;
    if (++w.count < 45) return;
    const fps = w.count / w.time;
    w.time = w.count = 0;
    if (fps > 42 || w.step >= 4) return;
    w.step++;
    if (w.step === 2) onThinGrass();
    else setDpr(Math.max(0.85, gl.getPixelRatio() * 0.8));
  });
  return null;
}

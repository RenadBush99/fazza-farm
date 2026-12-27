"use client";
import { Canvas } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { createLivingMaterial } from "../materials";
import { SPECIES, type TreeType } from "../species";
import { treeGeometry } from "../trees";

export default function Portrait() {
  const type = (new URLSearchParams(window.location.search).get("type") ?? "palm") as TreeType;
  const sp = SPECIES[type];
  const material = useMemo(() => createLivingMaterial({ side: THREE.DoubleSide }), []);
  useEffect(() => {
    document.documentElement.style.background = "transparent";
  }, []);
  const d = sp.height * 2.35;
  return (
    <div style={{ position: "fixed", inset: 0 }}>
      <Canvas
        shadows="percentage" frameloop="always" gl={{ alpha: true, antialias: true }}
        camera={{ fov: 28, position: [d * 0.35, sp.height * 0.62, d] }}
        onCreated={({ camera, gl }) => {
          camera.lookAt(0, sp.height * 0.5, 0);
          gl.toneMappingExposure = 1.02;
        }}
      >
        <hemisphereLight args={["#eef0dd", "#a89455", 1.9]} />
        <directionalLight color="#ffdba4" intensity={4.4} position={[-7, 11, 7]} castShadow shadow-mapSize={[2048, 2048]} shadow-normalBias={0.05} shadow-camera-left={-6} shadow-camera-right={6} shadow-camera-top={8} shadow-camera-bottom={-6} />
        <mesh geometry={treeGeometry(type, 0, 1)} material={material} castShadow receiveShadow />
      </Canvas>
    </div>
  );
}

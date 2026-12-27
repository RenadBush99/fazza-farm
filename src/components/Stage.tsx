"use client";
import dynamic from "next/dynamic";
import { useLayoutEffect } from "react";
import { useGarden, type View } from "@/garden/store";
import type { GardenInfo } from "@/garden/types";

const Garden = dynamic(() => import("@/garden/scene/Garden"), { ssr: false });

/** The world behind every page. A still of the garden holds the place until it wakes. */
export function Stage() {
  const ready = useGarden((s) => s.ready);
  const failed = useGarden((s) => s.failed);
  return (
    <div className="fixed inset-0 overflow-hidden bg-[#e9d9b0]" aria-hidden="true">
      {!failed && (
        <div className="absolute inset-0 touch-none" style={{ opacity: ready ? 1 : 0, transition: "opacity 1.4s ease" }}>
          <Garden />
        </div>
      )}
      <picture>
        <source media="(max-aspect-ratio: 4/5)" srcSet="/poster-tall.webp" />
        <img
          src="/poster-wide.webp" alt="" fetchPriority="high"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover"
          style={{ opacity: ready && !failed ? 0 : 1, filter: failed ? "none" : "blur(6px)", transform: failed ? "none" : "scale(1.03)", transition: "opacity 1.6s ease .15s" }}
        />
      </picture>
    </div>
  );
}

/** Tells the persistent stage which garden this page shows, and from where. */
export function useStage(garden: GardenInfo, initial: () => View) {
  useLayoutEffect(() => {
    const s = useGarden.getState();
    s.setGarden(garden);
    s.setView(initial());
    // Only a different garden restages the scene; later changes go through the store.
  }, [garden.key]);
}

export function Reset({ garden }: { garden: GardenInfo }) {
  useStage(garden, () => ({ kind: "landing" }));
  return null;
}

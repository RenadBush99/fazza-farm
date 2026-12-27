"use client";
import { create } from "zustand";
import type { TreeType } from "./species";
import type { GardenInfo, GardenTree } from "./types";

/**
 * What the garden is doing right now. The 3D stage lives in the layout and
 * outlives page changes; pages and panels steer it through this store.
 */
export type View =
  | { kind: "landing" }
  | { kind: "explore" }
  | { kind: "tree"; id: string }
  | { kind: "preview"; type: TreeType; spot: { id: number; x: number; z: number } }
  | { kind: "planting"; tree: GardenTree };

type GardenState = {
  garden: GardenInfo;
  view: View;
  ready: boolean;
  failed: boolean;
  setGarden: (garden: GardenInfo) => void;
  addTree: (tree: GardenTree) => void;
  removeTree: (id: string) => void;
  setView: (view: View) => void;
  setReady: () => void;
  setFailed: () => void;
};

export const useGarden = create<GardenState>((set) => ({
  garden: { key: "empty", title: "مزرعة فزعة", trees: [] },
  view: { kind: "landing" },
  ready: false,
  failed: false,
  setGarden: (garden) => set({ garden }),
  addTree: (tree) =>
    set((s) =>
      s.garden.trees.some((t) => t.id === tree.id)
        ? s
        : { garden: { ...s.garden, trees: [...s.garden.trees, tree] } },
    ),
  removeTree: (id) => set((s) => ({ garden: { ...s.garden, trees: s.garden.trees.filter((t) => t.id !== id) } })),
  setView: (view) => set({ view }),
  setReady: () => set({ ready: true }),
  setFailed: () => set({ failed: true }),
}));

// A handle for scripts/e2e.mjs and the console while developing
if (typeof window !== "undefined" && process.env.NODE_ENV === "development") Object.assign(window, { __garden: useGarden });

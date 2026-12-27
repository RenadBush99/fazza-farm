import type { TreeType } from "./species";

export type GardenTree = {
  id: string;
  type: TreeType;
  x: number;
  z: number;
  rotation: number;
  sender: string;
  message: string;
  createdAt: string;
};

export type GardenInfo = {
  /** Changes whenever a different garden is shown. */
  key: string;
  /** Written on the wooden sign at the entrance. */
  title: string;
  trees: GardenTree[];
};

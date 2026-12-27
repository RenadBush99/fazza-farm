export const TREE_TYPES = ["palm", "lemon", "orange", "olive", "mango"] as const;
export type TreeType = (typeof TREE_TYPES)[number];

export type Species = {
  id: TreeType;
  name: string;
  /** A line of meaning shown while choosing. */
  meaning: string;
  /** Overall height in metres when mature, and canopy centre/radius for framing and picking. */
  height: number;
  canopyY: number;
  canopyR: number;
  trunkR: number;
  accent: string;
};

export const SPECIES: Record<TreeType, Species> = {
  palm: { id: "palm", name: "نخلة", meaning: "للكرم الذي لا ينقطع", height: 7.6, canopyY: 5.9, canopyR: 2.3, trunkR: 0.35, accent: "#B5651D" },
  lemon: { id: "lemon", name: "شجرة ليمون", meaning: "لمن حضوره منعش", height: 3.7, canopyY: 2.35, canopyR: 1.35, trunkR: 0.3, accent: "#E3B81E" },
  orange: { id: "orange", name: "شجرة برتقال", meaning: "للفرح الذي نتقاسمه", height: 4.1, canopyY: 2.6, canopyR: 1.65, trunkR: 0.3, accent: "#E07B22" },
  olive: { id: "olive", name: "شجرة زيتون", meaning: "للسلام والعِشرة الطويلة", height: 4.4, canopyY: 2.9, canopyR: 1.9, trunkR: 0.5, accent: "#76804F" },
  mango: { id: "mango", name: "شجرة مانجو", meaning: "لمن ظلّه واسع", height: 5.6, canopyY: 3.5, canopyR: 2.4, trunkR: 0.4, accent: "#D9822B" },
};

export const isTreeType = (value: unknown): value is TreeType =>
  typeof value === "string" && (TREE_TYPES as readonly string[]).includes(value);

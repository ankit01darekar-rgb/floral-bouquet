import type { BouquetStyle } from "@/data/siteContent";

/** Camera shared by every 3D element. */
export const CAMERA = {
  fov: 35,
  z: 12,
  near: 0.1,
  far: 60,
};

/** Bouquet placement, in fractions of the visible width / height at z = 0. */
export const LAYOUT = {
  desktop: { x: 0.065, y: 0.015, heightFill: 0.86 },
  tablet: { x: 0.12, y: -0.02, heightFill: 0.7 },
  mobile: { x: 0, y: -0.035, heightFill: 0.5 },
  /** Total height of a procedural bouquet at scale 1 (flowers → ribbon tails). */
  bouquetHeight: 5.0,
  bouquetWidth: 3.5,
};

export type Tier = "low" | "medium" | "high";

/** Particle budgets per device tier. */
export const PETAL_BUDGET: Record<Tier, { back: number; front: number; intro: number }> = {
  low: { back: 110, front: 10, intro: 130 },
  medium: { back: 230, front: 20, intro: 190 },
  high: { back: 340, front: 30, intro: 240 },
};

export function detectTier(): Tier {
  if (typeof window === "undefined") return "medium";
  const w = window.innerWidth;
  const cores = navigator.hardwareConcurrency || 4;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced || w < 640 || cores <= 4) return "low";
  if (w < 1100 || cores <= 6) return "medium";
  return "high";
}

export type Breakpoint = "mobile" | "tablet" | "desktop";

export function breakpointFor(widthPx: number, heightPx: number): Breakpoint {
  if (widthPx < 720 || widthPx / heightPx < 0.85) return "mobile";
  if (widthPx < 1080) return "tablet";
  return "desktop";
}

/* ── Procedural bouquet recipes ───────────────────────────────────────────── */

export interface HeadSpec {
  /** "layered" = one bloom of concentric petals, "cluster" = dome of tiny florets, "spike" = tall spire. */
  kind: "layered" | "cluster" | "spike";
  layers: number;
  petalsPerLayer: number;
  /** Petal length / width relative to head radius. */
  petalLength: number;
  petalWidth: number;
  /** Tilt from the flower axis: inner → outer layer (radians). */
  tiltInner: number;
  tiltOuter: number;
  centerSize: number;
  /** Florets for cluster / spike kinds. */
  florets?: number;
}

export interface BouquetRecipe {
  headCount: number;
  headRadius: number;
  main: HeadSpec;
  /** Optional second flower type mixed in. */
  secondary?: { spec: HeadSpec; every: number; radius: number; lift?: number };
  leafCount: number;
  leafColor: string;
  stemColor: string;
}

const RANUNCULUS: HeadSpec = {
  kind: "layered",
  layers: 6,
  petalsPerLayer: 7,
  petalLength: 0.95,
  petalWidth: 1.05,
  tiltInner: 0.18,
  tiltOuter: 1.2,
  centerSize: 0.16,
};

const DAHLIA: HeadSpec = {
  kind: "layered",
  layers: 6,
  petalsPerLayer: 11,
  petalLength: 1.05,
  petalWidth: 0.5,
  tiltInner: 0.25,
  tiltOuter: 1.42,
  centerSize: 0.12,
};

const POPPY: HeadSpec = {
  kind: "layered",
  layers: 2,
  petalsPerLayer: 5,
  petalLength: 1.25,
  petalWidth: 1.5,
  tiltInner: 0.85,
  tiltOuter: 1.25,
  centerSize: 0.3,
};

const ANEMONE: HeadSpec = {
  kind: "layered",
  layers: 2,
  petalsPerLayer: 7,
  petalLength: 1.15,
  petalWidth: 0.95,
  tiltInner: 1.05,
  tiltOuter: 1.38,
  centerSize: 0.34,
};

const HYDRANGEA: HeadSpec = {
  kind: "cluster",
  layers: 1,
  petalsPerLayer: 4,
  petalLength: 0.3,
  petalWidth: 1.2,
  tiltInner: 1.3,
  tiltOuter: 1.3,
  centerSize: 0.04,
  florets: 46,
};

const DELPHINIUM: HeadSpec = {
  kind: "spike",
  layers: 1,
  petalsPerLayer: 5,
  petalLength: 0.24,
  petalWidth: 1.1,
  tiltInner: 1.1,
  tiltOuter: 1.1,
  centerSize: 0.03,
  florets: 22,
};

const SWEETPEA: HeadSpec = {
  kind: "layered",
  layers: 3,
  petalsPerLayer: 5,
  petalLength: 1.0,
  petalWidth: 1.35,
  tiltInner: 0.35,
  tiltOuter: 1.15,
  centerSize: 0.1,
};

const LISIANTHUS: HeadSpec = {
  kind: "layered",
  layers: 3,
  petalsPerLayer: 6,
  petalLength: 0.9,
  petalWidth: 1.1,
  tiltInner: 0.2,
  tiltOuter: 0.95,
  centerSize: 0.1,
};

export const BOUQUET_RECIPES: Record<BouquetStyle, BouquetRecipe> = {
  ranunculus: {
    headCount: 23,
    headRadius: 0.46,
    main: RANUNCULUS,
    secondary: { spec: ANEMONE, every: 5, radius: 0.4 },
    leafCount: 9,
    leafColor: "#5E8A3C",
    stemColor: "#7C9A4B",
  },
  dahlia: {
    headCount: 21,
    headRadius: 0.5,
    main: DAHLIA,
    secondary: { spec: LISIANTHUS, every: 3, radius: 0.3 },
    leafCount: 10,
    leafColor: "#B9C2B4",
    stemColor: "#7E9A58",
  },
  poppy: {
    headCount: 19,
    headRadius: 0.5,
    main: POPPY,
    leafCount: 12,
    leafColor: "#8DAA54",
    stemColor: "#86A04C",
  },
  hydrangea: {
    headCount: 11,
    headRadius: 0.7,
    main: HYDRANGEA,
    secondary: { spec: DELPHINIUM, every: 2, radius: 0.34, lift: 0.75 },
    leafCount: 12,
    leafColor: "#8FAE9C",
    stemColor: "#7C9A5E",
  },
  anemone: {
    headCount: 22,
    headRadius: 0.47,
    main: ANEMONE,
    secondary: { spec: LISIANTHUS, every: 4, radius: 0.3 },
    leafCount: 12,
    leafColor: "#71895A",
    stemColor: "#748F4E",
  },
  sweetpea: {
    headCount: 32,
    headRadius: 0.36,
    main: SWEETPEA,
    secondary: { spec: DAHLIA, every: 6, radius: 0.36 },
    leafCount: 8,
    leafColor: "#6F9A55",
    stemColor: "#7FA052",
  },
};

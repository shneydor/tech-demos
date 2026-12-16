import type { Exercise } from "./reps";
import type { View } from "./measure";

export type GhostName =
  | "nose"
  | "lShoulder"
  | "rShoulder"
  | "lElbow"
  | "rElbow"
  | "lWrist"
  | "rWrist"
  | "lHip"
  | "rHip"
  | "lKnee"
  | "rKnee"
  | "lAnkle"
  | "rAnkle";

export type GhostPoint = { x: number; y: number };

/** y is up. Hip center is the origin. Front-view shoulder span is 1. */
const PRESS_LOCKOUT: Record<GhostName, GhostPoint> = {
  nose: { x: 0, y: 2.55 },
  lShoulder: { x: -0.5, y: 1.42 },
  rShoulder: { x: 0.5, y: 1.42 },
  lElbow: { x: -0.4, y: 2.28 },
  rElbow: { x: 0.4, y: 2.28 },
  lWrist: { x: -0.34, y: 3.12 },
  rWrist: { x: 0.34, y: 3.12 },
  lHip: { x: -0.32, y: 0 },
  rHip: { x: 0.32, y: 0 },
  lKnee: { x: -0.28, y: -0.98 },
  rKnee: { x: 0.28, y: -0.98 },
  lAnkle: { x: -0.24, y: -1.9 },
  rAnkle: { x: 0.24, y: -1.9 },
};

const SQUAT_STAND: Record<GhostName, GhostPoint> = {
  ...PRESS_LOCKOUT,
  lElbow: { x: -0.78, y: 0.95 },
  rElbow: { x: 0.78, y: 0.95 },
  lWrist: { x: -0.82, y: 0.32 },
  rWrist: { x: 0.82, y: 0.32 },
};

const PRESS_SIDE: Record<GhostName, GhostPoint> = {
  nose: { x: 0.2, y: 2.55 },
  lShoulder: { x: 0, y: 1.42 },
  rShoulder: { x: 0.03, y: 1.42 },
  lElbow: { x: 0.04, y: 2.28 },
  rElbow: { x: 0.06, y: 2.28 },
  lWrist: { x: 0.02, y: 3.12 },
  rWrist: { x: 0.04, y: 3.12 },
  lHip: { x: 0, y: 0 },
  rHip: { x: 0.03, y: 0 },
  lKnee: { x: 0.05, y: -0.98 },
  rKnee: { x: 0.07, y: -0.98 },
  lAnkle: { x: 0.02, y: -1.9 },
  rAnkle: { x: 0.04, y: -1.9 },
};

const SQUAT_SIDE: Record<GhostName, GhostPoint> = {
  ...PRESS_SIDE,
  lElbow: { x: -0.08, y: 0.95 },
  rElbow: { x: -0.05, y: 0.95 },
  lWrist: { x: -0.1, y: 0.32 },
  rWrist: { x: -0.07, y: 0.32 },
};

export const GHOST_BONES: Array<[GhostName, GhostName]> = [
  ["nose", "lShoulder"],
  ["nose", "rShoulder"],
  ["lShoulder", "rShoulder"],
  ["lShoulder", "lElbow"],
  ["lElbow", "lWrist"],
  ["rShoulder", "rElbow"],
  ["rElbow", "rWrist"],
  ["lShoulder", "lHip"],
  ["rShoulder", "rHip"],
  ["lHip", "rHip"],
  ["lHip", "lKnee"],
  ["lKnee", "lAnkle"],
  ["rHip", "rKnee"],
  ["rKnee", "rAnkle"],
];

export function ghostTemplate(exercise: Exercise, view: View): Record<GhostName, GhostPoint> {
  if (view === "side") return exercise === "squat" ? SQUAT_SIDE : PRESS_SIDE;
  return exercise === "squat" ? SQUAT_STAND : PRESS_LOCKOUT;
}

/** Canvas point. Template y-up becomes image y-down. Side-view x follows the nose. */
export function projectGhost(
  point: GhostPoint,
  anchor: { x: number; y: number },
  unit: number,
  faceSign: number,
  view: View,
): { x: number; y: number } {
  const xMul = view === "side" ? faceSign : 1;
  return {
    x: anchor.x + point.x * xMul * unit,
    y: anchor.y - point.y * unit,
  };
}

export function ghostUnit(view: View, shoulderPx: number, torsoPx: number): number {
  if (view === "side") return torsoPx > 8 ? torsoPx / 1.42 : shoulderPx;
  if (shoulderPx > 8) return shoulderPx;
  return torsoPx > 8 ? torsoPx / 1.42 : 0;
}

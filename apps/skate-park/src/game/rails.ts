import type { Rail, Vec3 } from "./park";

export type RailContact = {
  rail: Rail;
  /** Distance along the rail from `a`. */
  s: number;
  length: number;
  /** Horizontal distance from the rail line. */
  lateral: number;
  /** Height of the board above the rail at the closest point. */
  dy: number;
  point: Vec3;
};

export type SnapOptions = { assist: boolean; minSpeed?: number };

export const SNAP = {
  lateral: 0.85,
  lateralAssist: 1.5,
  above: 0.45,
  aboveAssist: 0.8,
  below: 0.3,
  maxRise: 1,
  minSpeed: 2,
};

export function railLength(rail: Rail): number {
  return Math.hypot(rail.b.x - rail.a.x, rail.b.y - rail.a.y, rail.b.z - rail.a.z);
}

export function railDirection(rail: Rail): Vec3 {
  const len = railLength(rail);
  return { x: (rail.b.x - rail.a.x) / len, y: (rail.b.y - rail.a.y) / len, z: (rail.b.z - rail.a.z) / len };
}

export function railPoint(rail: Rail, s: number): Vec3 {
  const d = railDirection(rail);
  return { x: rail.a.x + d.x * s, y: rail.a.y + d.y * s, z: rail.a.z + d.z * s };
}

/** Closest point on the rail, measured in plan view. Null when the point is past either end. */
export function contactOnRail(rail: Rail, p: Vec3): RailContact | null {
  const dx = rail.b.x - rail.a.x;
  const dz = rail.b.z - rail.a.z;
  const t = ((p.x - rail.a.x) * dx + (p.z - rail.a.z) * dz) / (dx * dx + dz * dz);
  if (t < 0 || t > 1) return null;
  const length = railLength(rail);
  const point = railPoint(rail, t * length);
  return {
    rail,
    s: t * length,
    length,
    lateral: Math.hypot(p.x - point.x, p.z - point.z),
    dy: p.y - point.y,
    point,
  };
}

/**
 * Picks the nearest rail an airborne skater should lock onto.
 * He has to be level or falling, close to the line, and moving mostly along it.
 */
export function findSnap(
  rails: Rail[],
  p: Vec3,
  vel: Vec3,
  { assist, minSpeed = SNAP.minSpeed }: SnapOptions,
  skipId: string | null = null,
): RailContact | null {
  if (vel.y > SNAP.maxRise) return null;
  const maxLateral = assist ? SNAP.lateralAssist : SNAP.lateral;
  const maxAbove = assist ? SNAP.aboveAssist : SNAP.above;
  const minAlign = assist ? 0.35 : 0.6;
  const speed = Math.hypot(vel.x, vel.z);
  let best: RailContact | null = null;
  for (const rail of rails) {
    if (rail.id === skipId) continue;
    const c = contactOnRail(rail, p);
    if (!c || c.lateral > maxLateral || c.dy > maxAbove || c.dy < -SNAP.below) continue;
    const d = railDirection(rail);
    const along = Math.abs(vel.x * d.x + vel.z * d.z) / Math.hypot(d.x, d.z);
    if (along < minSpeed || along / speed < minAlign) continue;
    if (!best || c.lateral < best.lateral) best = c;
  }
  return best;
}

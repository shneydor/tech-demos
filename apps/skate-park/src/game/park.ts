export type Vec3 = { x: number; y: number; z: number };

/** A flat-topped block. */
export type Box = { kind: "box"; id: string; x0: number; x1: number; z0: number; z1: number; h: number };
/** A slope that rises or falls along z. */
export type Wedge = {
  kind: "wedge";
  id: string;
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  h0: number;
  h1: number;
};
/** A curved transition along a park end, with a flat deck behind the lip. `dir` points outwards. */
export type Quarter = {
  kind: "quarter";
  id: string;
  x0: number;
  x1: number;
  start: number;
  dir: 1 | -1;
  radius: number;
  height: number;
};
export type Solid = Box | Wedge | Quarter;

export type Rail = {
  id: string;
  name: string;
  /** Round rails stand on posts. Ledge rails are the edge of a solid block. */
  style: "round" | "ledge";
  a: Vec3;
  b: Vec3;
};

export type Ground = { h: number; nx: number; ny: number; nz: number; solid: Solid | null };

export const HALF_X = 19;
export const HALF_Z = 32.5;
export const WALL_HEIGHT = 5;

export const QP_RADIUS = 3.4;
export const QP_HEIGHT = 2.4;
/** Horizontal length of the curved part of a quarter pipe. */
export const QP_RUN = Math.sqrt(QP_RADIUS ** 2 - (QP_RADIUS - QP_HEIGHT) ** 2);
export const QP_START = 27;
export const QP_LIP = QP_START + QP_RUN;

const FUNBOX_H = 1.2;
const HUBBA = 0.45;
const PLATFORM_H = 1.4;

export const SOLIDS: Solid[] = [
  { kind: "quarter", id: "qp-north", x0: -HALF_X, x1: HALF_X, start: QP_START, dir: 1, radius: QP_RADIUS, height: QP_HEIGHT },
  { kind: "quarter", id: "qp-south", x0: -HALF_X, x1: HALF_X, start: -QP_START, dir: -1, radius: QP_RADIUS, height: QP_HEIGHT },

  { kind: "wedge", id: "kicker-a", x0: -6, x1: -3, z0: -17, z1: -14, h0: 0, h1: 1.25 },
  { kind: "wedge", id: "kicker-b", x0: 3, x1: 6, z0: 14, z1: 17, h0: 1.25, h1: 0 },

  { kind: "wedge", id: "funbox-up", x0: -2.6, x1: 2.6, z0: -7, z1: -3, h0: 0, h1: FUNBOX_H },
  { kind: "box", id: "funbox-top", x0: -2.6, x1: 2.6, z0: -3, z1: 3, h: FUNBOX_H },
  { kind: "wedge", id: "funbox-down", x0: -2.6, x1: 2.6, z0: 3, z1: 7, h0: FUNBOX_H, h1: 0 },
  { kind: "box", id: "hubba-top", x0: 1.9, x1: 2.6, z0: -3, z1: 3, h: FUNBOX_H + HUBBA },
  { kind: "wedge", id: "hubba-down", x0: 1.9, x1: 2.6, z0: 3, z1: 7, h0: FUNBOX_H + HUBBA, h1: HUBBA },

  { kind: "wedge", id: "stairs-bank", x0: 7, x1: 11, z0: -14, z1: -9, h0: 0, h1: PLATFORM_H },
  { kind: "box", id: "stairs-top", x0: 7, x1: 11, z0: -9, z1: -4, h: PLATFORM_H },
  { kind: "wedge", id: "stairs", x0: 7, x1: 11, z0: -4, z1: 1, h0: PLATFORM_H, h1: 0 },

  { kind: "box", id: "ledge-west", x0: -16.2, x1: -14.6, z0: -13, z1: -1, h: 0.5 },
  { kind: "box", id: "ledge-east", x0: 14.6, x1: 16.2, z0: 3, z1: 15, h: 0.5 },
  { kind: "box", id: "boombox", x0: -16.2, x1: -14.95, z0: -10.2, z1: -8.8, h: 1.6 },
];

export const BOOMBOX = { x: -15.6, y: 0.5, z: -9.5, width: 1.7, yaw: 2.4 };

export const RAILS: Rail[] = [
  { id: "flat-rail", name: "Flat Rail", style: "round", a: { x: -9.5, y: 0.55, z: -7 }, b: { x: -9.5, y: 0.55, z: 7 } },
  { id: "down-rail", name: "Down Rail", style: "round", a: { x: 9, y: 1.95, z: -4.4 }, b: { x: 9, y: 0.5, z: 1.2 } },
  { id: "hubba-flat", name: "Hubba", style: "ledge", a: { x: 1.95, y: 1.65, z: -3 }, b: { x: 1.95, y: 1.65, z: 3 } },
  { id: "hubba-slope", name: "Hubba", style: "ledge", a: { x: 1.95, y: 1.65, z: 3 }, b: { x: 1.95, y: 0.45, z: 7 } },
  { id: "ledge-west", name: "Ledge", style: "ledge", a: { x: -14.65, y: 0.5, z: -13 }, b: { x: -14.65, y: 0.5, z: -1 } },
  { id: "ledge-east", name: "Ledge", style: "ledge", a: { x: 14.65, y: 0.5, z: 3 }, b: { x: 14.65, y: 0.5, z: 15 } },
];

/** Golden Deck positions. Each one sits on the line a jump or grind naturally takes. */
export const DECKS: Vec3[] = [
  { x: -4.5, y: 2.75, z: -11.2 },
  { x: 4.5, y: 2.75, z: 11.2 },
  { x: -0.4, y: 2.9, z: 0 },
  { x: -9.5, y: 2, z: 1 },
  { x: 9, y: 2.75, z: -1.4 },
  { x: -4.5, y: 4.3, z: 29.2 },
];

export const SPAWN = { x: -4.5, z: -25.2, heading: 0 };

/** Height and slope of a solid under (x, z), or null when the point is outside it. */
export function sampleSolid(s: Solid, x: number, z: number): { h: number; dz: number } | null {
  if (x < s.x0 || x > s.x1) return null;
  if (s.kind === "quarter") {
    const d = (z - s.start) * s.dir;
    if (d <= 0) return null;
    const run = Math.sqrt(s.radius ** 2 - (s.radius - s.height) ** 2);
    if (d >= run) return { h: s.height, dz: 0 };
    const drop = Math.sqrt(s.radius ** 2 - d * d);
    return { h: s.radius - drop, dz: (d / drop) * s.dir };
  }
  if (z < s.z0 || z > s.z1) return null;
  if (s.kind === "box") return { h: s.h, dz: 0 };
  const slope = (s.h1 - s.h0) / (s.z1 - s.z0);
  return { h: s.h0 + slope * (z - s.z0), dz: slope };
}

/** Highest surface at (x, z) with its unit normal. */
export function sampleGround(x: number, z: number): Ground {
  let h = 0;
  let dz = 0;
  let solid: Solid | null = null;
  for (const s of SOLIDS) {
    const hit = sampleSolid(s, x, z);
    if (hit && hit.h > h) {
      h = hit.h;
      dz = hit.dz;
      solid = s;
    }
  }
  const len = Math.hypot(dz, 1);
  return { h, nx: 0, ny: 1 / len, nz: -dz / len, solid };
}

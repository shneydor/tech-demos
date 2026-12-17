export type Point = {
  x: number;
  y: number;
  z?: number;
  visibility?: number;
};

export const IDX = {
  nose: 0,
  leftEar: 7,
  rightEar: 8,
  leftShoulder: 11,
  rightShoulder: 12,
  leftElbow: 13,
  rightElbow: 14,
  leftWrist: 15,
  rightWrist: 16,
  leftIndex: 19,
  rightIndex: 20,
  leftHip: 23,
  rightHip: 24,
  leftKnee: 25,
  rightKnee: 26,
  leftAnkle: 27,
  rightAnkle: 28,
} as const;

export function seen(point: Point | undefined, min = 0.35): point is Point {
  if (!point) return false;
  if (point.visibility == null) return true;
  return point.visibility >= min;
}

/** Interior angle at `b`, in degrees. Uses z when it is present. */
export function angleAt(a: Point, b: Point, c: Point): number | null {
  const ab = { x: a.x - b.x, y: a.y - b.y, z: (a.z ?? 0) - (b.z ?? 0) };
  const cb = { x: c.x - b.x, y: c.y - b.y, z: (c.z ?? 0) - (b.z ?? 0) };
  const magAb = Math.hypot(ab.x, ab.y, ab.z);
  const magCb = Math.hypot(cb.x, cb.y, cb.z);
  if (magAb < 1e-5 || magCb < 1e-5) return null;
  const cos = (ab.x * cb.x + ab.y * cb.y + ab.z * cb.z) / (magAb * magCb);
  const clamped = Math.min(1, Math.max(-1, cos));
  return (Math.acos(clamped) * 180) / Math.PI;
}

export function average(values: Array<number | null>): number | null {
  const usable = values.filter((value): value is number => value != null && Number.isFinite(value));
  if (!usable.length) return null;
  return usable.reduce((sum, value) => sum + value, 0) / usable.length;
}

export function distPx(a: Point, b: Point, videoWidth: number, videoHeight: number): number {
  const dx = (a.x - b.x) * videoWidth;
  const dy = (a.y - b.y) * videoHeight;
  return Math.hypot(dx, dy);
}

export type FrameRect = { x: number; y: number; w: number; h: number };

/** Letterboxed rectangle of a video drawn with object-fit: contain. */
export function containRect(boxW: number, boxH: number, mediaW: number, mediaH: number): FrameRect {
  if (boxW <= 0 || boxH <= 0 || mediaW <= 0 || mediaH <= 0) {
    return { x: 0, y: 0, w: Math.max(0, boxW), h: Math.max(0, boxH) };
  }
  const scale = Math.min(boxW / mediaW, boxH / mediaH);
  const w = mediaW * scale;
  const h = mediaH * scale;
  return { x: (boxW - w) / 2, y: (boxH - h) / 2, w, h };
}

export function landmarkToCanvas(point: Point, rect: FrameRect, mirror: boolean): { x: number; y: number } {
  const x = mirror ? 1 - point.x : point.x;
  return { x: rect.x + x * rect.w, y: rect.y + point.y * rect.h };
}

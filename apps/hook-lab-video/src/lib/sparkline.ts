export type Box = { width: number; height: number; top: number; bottom: number };

/** One shared vertical scale, so the three sparklines can be compared by eye. */
export const SCORE_RANGE = { min: 0.3, max: 0.5 };

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export function timeToX(time: number, duration: number, width: number): number {
  if (!(duration > 0)) return 0;
  return (clamp(time, 0, duration) / duration) * width;
}

export function xToTime(x: number, duration: number, width: number): number {
  if (!(width > 0) || !(duration > 0)) return 0;
  return (clamp(x, 0, width) / width) * duration;
}

/** Sample i covers second i. Past the last sample, the last one stays current. */
export function frameAtTime(time: number, frameCount: number): number {
  return clamp(Math.floor(time), 0, Math.max(0, frameCount - 1));
}

/** Height of the drawn line at a time. For placing the dot only, never shown as a score. */
export function lineValueAtTime(scores: number[], time: number): number {
  const t = clamp(time, 0, scores.length - 1);
  const i = Math.floor(t);
  const next = scores[Math.min(i + 1, scores.length - 1)];
  return scores[i] + (next - scores[i]) * (t - i);
}

export function scoreToY(score: number, box: Box): number {
  const share = (score - SCORE_RANGE.min) / (SCORE_RANGE.max - SCORE_RANGE.min);
  return box.height - box.bottom - share * (box.height - box.top - box.bottom);
}

export function linePath(scores: number[], duration: number, box: Box): string {
  return scores
    .map((score, second) => {
      const x = timeToX(second, duration, box.width).toFixed(2);
      return `${second === 0 ? "M" : "L"}${x} ${scoreToY(score, box).toFixed(2)}`;
    })
    .join(" ");
}

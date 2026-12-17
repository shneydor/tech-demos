export type SpeedState = {
  yPx: number | null;
  ema: number;
  peak: number;
};

export function createSpeed(): SpeedState {
  return { yPx: null, ema: 0, peak: 0 };
}

/**
 * Pixels per meter from the larger of two assumed proportions:
 * shoulder width ≈ 22% of stature, shoulder-to-hip ≈ 30% of stature.
 * The larger pixel measure is the one less foreshortened by the camera.
 */
export function pxPerMeter(shoulderPx: number, torsoPx: number, heightCm: number): number | null {
  const heightM = heightCm / 100;
  if (!(heightM > 0.5 && heightM < 2.6)) return null;
  const scales: number[] = [];
  if (shoulderPx > 12) scales.push(shoulderPx / (heightM * 0.22));
  if (torsoPx > 12) scales.push(torsoPx / (heightM * 0.3));
  if (!scales.length) return null;
  return Math.max(...scales);
}

export function stepSpeed(
  state: SpeedState,
  input: {
    yPx: number | null;
    pxPerMeter: number | null;
    dt: number;
    resetPeak: boolean;
    framePx?: number;
  },
): { state: SpeedState; upMps: number } {
  const peak = input.resetPeak ? 0 : state.peak;
  const framePx = input.framePx ?? 720;
  if (
    state.yPx == null ||
    input.yPx == null ||
    input.pxPerMeter == null ||
    input.pxPerMeter <= 0 ||
    input.dt <= 0 ||
    input.dt > 3
  ) {
    return { state: { yPx: input.yPx, ema: state.ema, peak }, upMps: state.ema };
  }

  // A seek or a loop teleports the hands. A slow sample of a real press does not.
  const jumped = Math.abs(input.yPx - state.yPx) > framePx * 0.45;
  if (jumped) {
    return { state: { yPx: input.yPx, ema: 0, peak }, upMps: 0 };
  }

  const up = -(input.yPx - state.yPx) / input.pxPerMeter / input.dt;
  const clamped = Math.max(-3.5, Math.min(3.5, up));
  const ema = state.ema * 0.62 + clamped * 0.38;
  return {
    state: { yPx: input.yPx, ema, peak: Math.max(peak, Math.max(0, ema)) },
    upMps: ema,
  };
}

/** Mechanical power against gravity for the external load. Illustrative. */
export function powerWatts(upMps: number, loadKg: number): number {
  if (!(loadKg > 0)) return 0;
  return Math.max(0, upMps) * loadKg * 9.81;
}

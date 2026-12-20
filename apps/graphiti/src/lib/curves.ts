export interface Curve {
  d: string
  x: number
  y: number
}

/** Quadratic curves fanned along the normal. `t` picks where the label sits. */
export function fanCurve(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  index: number,
  count: number,
  t: number,
): Curve {
  const dx = x2 - x1
  const dy = y2 - y1
  const len = Math.hypot(dx, dy) || 1
  const nx = -dy / len
  const ny = dx / len
  const offset = (index - (count - 1) / 2) * 58
  const cx = (x1 + x2) / 2 + nx * offset
  const cy = (y1 + y2) / 2 + ny * offset
  const u = 1 - t
  return {
    d: `M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`,
    x: u * u * x1 + 2 * u * t * cx + t * t * x2,
    y: u * u * y1 + 2 * u * t * cy + t * t * y2,
  }
}

export function labelT(index: number, count: number): number {
  if (count <= 1) return 0.5
  if (count === 2) return index === 0 ? 0.36 : 0.66
  return 0.28 + index * 0.22
}

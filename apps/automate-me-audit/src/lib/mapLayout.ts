import { READINESS_LINE, VALUE_LINE } from './rubric'
import type { Override, Quadrant } from './types'

/** Plot fractions, 0-1, with y measured from the bottom. */
export const X_SPLIT = READINESS_LINE / 100
export const Y_SPLIT = 0.5

export const topValue = (values: number[]) =>
  Math.max(3, Math.ceil(Math.max(0, ...values)))

/** Piecewise linear, so the value line stays at half height however large the top value is. */
export function valueToY(value: number, top: number): number {
  if (value <= VALUE_LINE) return (value / VALUE_LINE) * Y_SPLIT
  return Y_SPLIT + ((value - VALUE_LINE) / (top - VALUE_LINE)) * (1 - Y_SPLIT)
}

export function quadrantAt(x: number, y: number): Quadrant {
  if (y >= Y_SPLIT) return x >= X_SPLIT ? 'automate' : 'assist'
  return x >= X_SPLIT ? 'ignore' : 'human'
}

export function centerOf(quadrant: Quadrant): Override {
  const right = quadrant === 'automate' || quadrant === 'ignore'
  const upper = quadrant === 'automate' || quadrant === 'assist'
  return {
    quadrant,
    x: right ? (1 + X_SPLIT) / 2 : X_SPLIT / 2,
    y: upper ? 0.75 : 0.25,
  }
}

type Rect = { left: number; top: number; right: number; bottom: number }
export type MarkerInput = { id: string; x: number; y: number; labelWidth: number }
export type MarkerPlace = { id: string; left: number; top: number; flip: boolean }

const overlaps = (a: Rect, b: Rect) =>
  a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom

/**
 * Positions are pixels of the marker center. Overlaps are resolved by moving
 * the lower marker down. If that would cross the value line, the stack shifts
 * up together, so order is kept and every marker stays in its quadrant.
 */
export function placeMarkers(
  markers: MarkerInput[],
  size: { width: number; height: number; radius: number; lineX: number; lineY: number },
  obstacles: Rect[],
): MarkerPlace[] {
  const { width, height, radius, lineX, lineY } = size
  const gap = 3
  const placed = markers.map(({ id, x, y, labelWidth }) => {
    const rightEdge = x < lineX ? lineX : width
    const leftEdge = x < lineX ? 0 : lineX
    const fitsRight = x + radius + labelWidth <= rightEdge
    const fitsLeft = x - radius - labelWidth >= leftEdge
    const flip = !fitsRight && (fitsLeft || x + radius + labelWidth > width)
    const above = y <= lineY
    const min = (above ? 0 : lineY) + radius + 2
    const max = (above ? lineY : height) - radius - 2
    return {
      id,
      left: x,
      top: Math.min(max, Math.max(min, y)),
      flip,
      min,
      max,
      labelWidth,
    }
  })

  const rectOf = (marker: (typeof placed)[number]): Rect => ({
    left: marker.left - radius - (marker.flip ? marker.labelWidth : 0),
    right: marker.left + radius + (marker.flip ? 0 : marker.labelWidth),
    top: marker.top - radius - gap,
    bottom: marker.top + radius + gap,
  })

  const byHeight = () =>
    [...placed].sort((a, b) => a.top - b.top || a.left - b.left || a.id.localeCompare(b.id))

  const spacing = radius * 2 + gap * 2
  for (const marker of placed) {
    for (const obstacle of obstacles) {
      if (!overlaps(rectOf(marker), obstacle)) continue
      const down = obstacle.bottom + radius + gap
      const up = obstacle.top - radius - gap
      marker.top = down <= marker.max ? down : Math.max(marker.min, up)
    }
  }

  // Pack each colliding run downward, then slide the run up if it hits the quadrant edge.
  for (const half of [true, false]) {
    const group = byHeight().filter((marker) => marker.min === (half ? radius + 2 : lineY + radius + 2))
    let run: typeof group = []
    const flush = () => {
      if (run.length < 2) {
        run = []
        return
      }
      const max = run[0]!.max
      const min = run[0]!.min
      let cursor = run[0]!.top
      for (const marker of run) {
        marker.top = Math.max(marker.top, cursor)
        cursor = marker.top + spacing
      }
      const overflow = run[run.length - 1]!.top - max
      if (overflow > 0) {
        for (const marker of run) marker.top -= overflow
      }
      if (run[0]!.top < min) {
        const span = max - min
        const step = run.length === 1 ? 0 : span / (run.length - 1)
        run.forEach((marker, index) => {
          marker.top = min + step * index
        })
      }
      run = []
    }
    for (const marker of group) {
      const prev = run[run.length - 1]
      const beside =
        prev &&
        rectOf(prev).left < rectOf(marker).right &&
        rectOf(marker).left < rectOf(prev).right
      if (beside && (overlaps(rectOf(prev), rectOf(marker)) || marker.top < prev.top + spacing)) {
        run.push(marker)
      } else {
        flush()
        run = [marker]
      }
    }
    flush()
  }

  return placed.map(({ id, left, top, flip }) => ({ id, left, top, flip }))
}

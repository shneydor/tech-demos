import { layoutPrism, type LayoutResult, type PaperId } from './layout.ts'
import { inwardNormal, outlineFromRgba, type Detail, type OutlineResult } from './mask.ts'
import type { Vec2 } from './geom.ts'

export type BuiltModel = LayoutResult & {
  outline: OutlineResult
  photoUrl: string
  photoWidth: number
  photoHeight: number
}

function hex(r: number, g: number, b: number): string {
  const c = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0')
  return `#${c(r)}${c(g)}${c(b)}`
}

export function edgeColorsFromPixels(rgba: Uint8ClampedArray, w: number, h: number, poly: Vec2[]): string[] {
  return poly.map((a, i) => {
    const b = poly[(i + 1) % poly.length]
    const inn = inwardNormal(a, b)
    let r = 0
    let g = 0
    let bl = 0
    let n = 0
    for (let s = 0; s <= 8; s++) {
      const t = s / 8
      const x = Math.round(a.x + (b.x - a.x) * t + inn.x * 2.5)
      const y = Math.round(a.y + (b.y - a.y) * t + inn.y * 2.5)
      if (x < 0 || y < 0 || x >= w || y >= h) continue
      const o = (y * w + x) * 4
      r += rgba[o]
      g += rgba[o + 1]
      bl += rgba[o + 2]
      n++
    }
    if (!n) return '#c5c8c2'
    return hex(r / n, g / n, bl / n)
  })
}

/** Trace on a smaller bitmap so closing a wordmark stays cheap, then map back. */
export function fitRgba(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  maxSide = 260,
): { rgba: Uint8ClampedArray; width: number; height: number; scale: number } {
  const scale = Math.min(1, maxSide / Math.max(width, height))
  if (scale >= 0.999) return { rgba, width, height, scale: 1 }
  const nw = Math.max(8, Math.round(width * scale))
  const nh = Math.max(8, Math.round(height * scale))
  const out = new Uint8ClampedArray(nw * nh * 4)
  for (let y = 0; y < nh; y++) {
    const sy = Math.min(height - 1, Math.round(y / scale))
    for (let x = 0; x < nw; x++) {
      const sx = Math.min(width - 1, Math.round(x / scale))
      const s = (sy * width + sx) * 4
      const d = (y * nw + x) * 4
      out[d] = rgba[s]
      out[d + 1] = rgba[s + 1]
      out[d + 2] = rgba[s + 2]
      out[d + 3] = rgba[s + 3]
    }
  }
  return { rgba: out, width: nw, height: nh, scale }
}

export function buildFromRgba(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  photoUrl: string,
  detail: Detail,
  paper: PaperId,
): BuiltModel {
  const fitted = fitRgba(rgba, width, height)
  const traced = outlineFromRgba(fitted.rgba, fitted.width, fitted.height, detail)
  const polygon = traced.polygon.map((p) => ({ x: p.x / fitted.scale, y: p.y / fitted.scale }))
  const outline = { ...traced, polygon }
  const colors = edgeColorsFromPixels(rgba, width, height, polygon)
  const layout = layoutPrism(polygon, colors, paper)
  return { ...layout, outline, photoUrl, photoWidth: width, photoHeight: height }
}

export function canvasPixels(canvas: HTMLCanvasElement): {
  rgba: Uint8ClampedArray
  width: number
  height: number
  url: string
} {
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw new Error('Could not read the picture.')
  const rgba = ctx.getImageData(0, 0, canvas.width, canvas.height).data
  return { rgba, width: canvas.width, height: canvas.height, url: canvas.toDataURL('image/png') }
}

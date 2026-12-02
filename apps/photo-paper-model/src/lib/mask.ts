import {
  chaikin,
  dedupe,
  dist,
  ensurePositiveArea,
  selfIntersects,
  signedArea,
  simplifyToCount,
  type Vec2,
} from './geom.ts'

export type Detail = 'simple' | 'medium' | 'detailed'

export const DETAIL_PRESET: Record<
  Detail,
  { target: number; smoothClose: number; maxClose: number; label: string }
> = {
  simple: { target: 14, smoothClose: 3, maxClose: 10, label: 'Simple' },
  medium: { target: 16, smoothClose: 2, maxClose: 7, label: 'Medium' },
  detailed: { target: 26, smoothClose: 1, maxClose: 4, label: 'Detailed' },
}

const DIRS: Array<[number, number]> = [
  [1, 0],
  [1, 1],
  [0, 1],
  [-1, 1],
  [-1, 0],
  [-1, -1],
  [0, -1],
  [1, -1],
]

function fgAt(mask: Uint8Array, w: number, h: number, x: number, y: number): boolean {
  if (x < 0 || y < 0 || x >= w || y >= h) return false
  return mask[y * w + x] === 1
}

export function traceOuter(mask: Uint8Array, w: number, h: number): Vec2[] {
  let sx = -1
  let sy = -1
  for (let y = 0; y < h && sx < 0; y++) {
    for (let x = 0; x < w; x++) {
      if (mask[y * w + x] === 1 && !fgAt(mask, w, h, x - 1, y)) {
        sx = x
        sy = y
        break
      }
    }
  }
  if (sx < 0) return []

  const pts: Vec2[] = []
  let x = sx
  let y = sy
  let bx = sx - 1
  let by = sy
  const limit = w * h * 2
  for (let step = 0; step < limit; step++) {
    pts.push({ x: x + 0.5, y: y + 0.5 })
    const bdx = Math.sign(bx - x)
    const bdy = Math.sign(by - y)
    let startK = 4
    for (let k = 0; k < 8; k++) {
      if (DIRS[k][0] === bdx && DIRS[k][1] === bdy) {
        startK = k
        break
      }
    }
    let found = false
    for (let k = 1; k <= 8; k++) {
      const nd = (startK + k) % 8
      const nx = x + DIRS[nd][0]
      const ny = y + DIRS[nd][1]
      if (fgAt(mask, w, h, nx, ny)) {
        bx = x
        by = y
        x = nx
        y = ny
        found = true
        break
      }
    }
    if (!found) break
    if (x === sx && y === sy) break
  }
  return dedupe(pts, 0.75)
}

function diskOffsets(radius: number): Array<[number, number]> {
  const r = Math.max(0, radius)
  const out: Array<[number, number]> = []
  for (let y = -r; y <= r; y++) {
    for (let x = -r; x <= r; x++) {
      if (x * x + y * y <= r * r + 0.2) out.push([x, y])
    }
  }
  return out
}

export function dilate(mask: Uint8Array, w: number, h: number, radius: number): Uint8Array {
  if (radius <= 0) return mask.slice()
  const out = new Uint8Array(mask.length)
  const offs = diskOffsets(radius)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (mask[y * w + x] !== 1) continue
      for (const [dx, dy] of offs) {
        const nx = x + dx
        const ny = y + dy
        if (nx >= 0 && ny >= 0 && nx < w && ny < h) out[ny * w + nx] = 1
      }
    }
  }
  return out
}

export function erode(mask: Uint8Array, w: number, h: number, radius: number): Uint8Array {
  if (radius <= 0) return mask.slice()
  const out = new Uint8Array(mask.length)
  const offs = diskOffsets(radius)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (mask[y * w + x] !== 1) continue
      let keep = true
      for (const [dx, dy] of offs) {
        const nx = x + dx
        const ny = y + dy
        if (nx < 0 || ny < 0 || nx >= w || ny >= h || mask[ny * w + nx] !== 1) {
          keep = false
          break
        }
      }
      if (keep) out[y * w + x] = 1
    }
  }
  return out
}

export function closeMask(mask: Uint8Array, w: number, h: number, radius: number): Uint8Array {
  if (radius <= 0) return mask.slice()
  return erode(dilate(mask, w, h, radius), w, h, radius)
}

function countAndDropTiny(mask: Uint8Array, w: number, h: number, minRatio: number): Uint8Array {
  const labels = new Int32Array(mask.length)
  const sizes: number[] = []
  let current = 0
  const stack: number[] = []
  for (let i = 0; i < mask.length; i++) {
    if (mask[i] !== 1 || labels[i] !== 0) continue
    current++
    let size = 0
    stack.push(i)
    labels[i] = current
    while (stack.length) {
      const idx = stack.pop() as number
      size++
      const x = idx % w
      const y = (idx / w) | 0
      const neigh = [idx - 1, idx + 1, idx - w, idx + w]
      const ok = [x > 0, x + 1 < w, y > 0, y + 1 < h]
      for (let k = 0; k < 4; k++) {
        if (!ok[k]) continue
        const n = neigh[k]
        if (mask[n] === 1 && labels[n] === 0) {
          labels[n] = current
          stack.push(n)
        }
      }
    }
    sizes[current] = size
  }
  let largest = 0
  for (let i = 1; i < sizes.length; i++) largest = Math.max(largest, sizes[i] || 0)
  const min = Math.max(8, largest * minRatio)
  const out = mask.slice()
  if (largest === 0) return out
  for (let i = 0; i < mask.length; i++) {
    if (mask[i] === 1 && (sizes[labels[i]] || 0) < min) out[i] = 0
  }
  return out
}

function largestComponent(mask: Uint8Array, w: number, h: number): Uint8Array {
  return countAndDropTiny(mask, w, h, 1)
}

function componentCount(mask: Uint8Array, w: number, h: number, minSize: number): number {
  const seen = new Uint8Array(mask.length)
  let count = 0
  const stack: number[] = []
  for (let i = 0; i < mask.length; i++) {
    if (mask[i] !== 1 || seen[i]) continue
    let size = 0
    stack.push(i)
    seen[i] = 1
    while (stack.length) {
      const idx = stack.pop() as number
      size++
      const x = idx % w
      const y = (idx / w) | 0
      const neigh = [idx - 1, idx + 1, idx - w, idx + w]
      const ok = [x > 0, x + 1 < w, y > 0, y + 1 < h]
      for (let k = 0; k < 4; k++) {
        if (!ok[k]) continue
        const n = neigh[k]
        if (mask[n] === 1 && !seen[n]) {
          seen[n] = 1
          stack.push(n)
        }
      }
    }
    if (size >= minSize) count++
  }
  return count
}

/** Enclosed background becomes foreground so letter counters are not cut out. */
export function fillHoles(mask: Uint8Array, w: number, h: number): Uint8Array {
  const reached = new Uint8Array(mask.length)
  const stack: number[] = []
  const push = (i: number) => {
    if (i < 0 || i >= mask.length || reached[i] || mask[i] === 1) return
    reached[i] = 1
    stack.push(i)
  }
  for (let x = 0; x < w; x++) {
    push(x)
    push((h - 1) * w + x)
  }
  for (let y = 0; y < h; y++) {
    push(y * w)
    push(y * w + (w - 1))
  }
  while (stack.length) {
    const idx = stack.pop() as number
    const x = idx % w
    const y = (idx / w) | 0
    if (x > 0) push(idx - 1)
    if (x + 1 < w) push(idx + 1)
    if (y > 0) push(idx - w)
    if (y + 1 < h) push(idx + w)
  }
  const out = mask.slice()
  for (let i = 0; i < mask.length; i++) {
    if (!reached[i]) out[i] = 1
  }
  return out
}

function interiorPoint(mask: Uint8Array, w: number, h: number): { x: number; y: number } | null {
  const dist = new Int16Array(mask.length)
  dist.fill(-1)
  const q = new Int32Array(mask.length)
  let qs = 0
  let qe = 0
  const seed = (i: number) => {
    if (dist[i] !== -1) return
    dist[i] = 0
    q[qe++] = i
  }
  for (let i = 0; i < mask.length; i++) if (mask[i] !== 1) seed(i)
  for (let x = 0; x < w; x++) {
    seed(x)
    seed((h - 1) * w + x)
  }
  for (let y = 0; y < h; y++) {
    seed(y * w)
    seed(y * w + (w - 1))
  }
  while (qs < qe) {
    const idx = q[qs++]
    const x = idx % w
    const y = (idx / w) | 0
    const d = dist[idx]
    const neigh = [idx - 1, idx + 1, idx - w, idx + w]
    const ok = [x > 0, x + 1 < w, y > 0, y + 1 < h]
    for (let k = 0; k < 4; k++) {
      if (!ok[k]) continue
      const n = neigh[k]
      if (dist[n] === -1) {
        dist[n] = d + 1
        q[qe++] = n
      }
    }
  }
  let best = -1
  let bx = 0
  let by = 0
  for (let i = 0; i < mask.length; i++) {
    if (mask[i] === 1 && dist[i] > best) {
      best = dist[i]
      bx = i % w
      by = (i / w) | 0
    }
  }
  if (best < 0) return null
  return { x: bx, y: by }
}

/** Keep the contour's leftmost, rightmost, top, and bottom points so a coarse outline still reaches the artwork. */
function preserveExtremes(source: Vec2[], simplified: Vec2[]): Vec2[] {
  if (source.length < 4 || simplified.length < 4) return simplified
  let minX = source[0]
  let maxX = source[0]
  let minY = source[0]
  let maxY = source[0]
  for (const p of source) {
    if (p.x < minX.x) minX = p
    if (p.x > maxX.x) maxX = p
    if (p.y < minY.y) minY = p
    if (p.y > maxY.y) maxY = p
  }
  const poly = simplified.slice()
  for (const extreme of [minX, maxX, minY, maxY]) {
    if (poly.some((p) => dist(p, extreme) < 5)) continue
    let best = 0
    let bestD = Infinity
    for (let i = 0; i < poly.length; i++) {
      const d = dist(poly[i], extreme)
      if (d < bestD) {
        bestD = d
        best = i
      }
    }
    poly.splice(best + 1, 0, extreme)
  }
  const next = ensurePositiveArea(dedupe(poly, 0.6))
  return selfIntersects(next) ? simplified : next
}

export function radialOutline(mask: Uint8Array, w: number, h: number, count: number): Vec2[] {
  const origin = interiorPoint(mask, w, h)
  if (!origin) return []
  const pts: Vec2[] = []
  const maxR = Math.hypot(w, h)
  for (let i = 0; i < count; i++) {
    const ang = -Math.PI / 2 + (i / count) * Math.PI * 2
    const dx = Math.cos(ang)
    const dy = Math.sin(ang)
    let last: Vec2 | null = null
    for (let s = 0; s < maxR; s += 0.75) {
      const x = Math.round(origin.x + dx * s)
      const y = Math.round(origin.y + dy * s)
      if (x < 0 || y < 0 || x >= w || y >= h || mask[y * w + x] !== 1) break
      last = { x: x + 0.5, y: y + 0.5 }
    }
    if (last) pts.push(last)
  }
  return ensurePositiveArea(dedupe(pts, 0.5))
}

export function foregroundMask(rgba: Uint8ClampedArray, w: number, h: number, threshold: number): Uint8Array {
  const mask = new Uint8Array(w * h)
  let alphaCut = 0
  const step = Math.max(1, Math.floor((w * h) / 4000))
  let samples = 0
  for (let i = 0; i < w * h; i += step) {
    samples++
    if (rgba[i * 4 + 3] < 250) alphaCut++
  }
  const useAlpha = samples > 0 && alphaCut / samples > 0.08
  const corners = [0, w - 1, (h - 1) * w, (h - 1) * w + (w - 1)]
  let br = 0
  let bg = 0
  let bb = 0
  for (const c of corners) {
    br += rgba[c * 4]
    bg += rgba[c * 4 + 1]
    bb += rgba[c * 4 + 2]
  }
  br /= corners.length
  bg /= corners.length
  bb /= corners.length
  for (let i = 0; i < w * h; i++) {
    const r = rgba[i * 4]
    const g = rgba[i * 4 + 1]
    const b = rgba[i * 4 + 2]
    const a = rgba[i * 4 + 3]
    if (useAlpha) {
      if (a > 24) mask[i] = 1
      continue
    }
    const dr = r - br
    const dg = g - bg
    const db = b - bb
    if (Math.sqrt(dr * dr + dg * dg + db * db) > threshold) mask[i] = 1
  }
  return mask
}

function foregroundRatio(mask: Uint8Array): number {
  let n = 0
  for (let i = 0; i < mask.length; i++) if (mask[i]) n++
  return n / mask.length
}

export type OutlineResult = {
  polygon: Vec2[]
  warning?: string
  fallback: 'none' | 'rectangle' | 'radial'
}

function rectangle(w: number, h: number): Vec2[] {
  const m = 0.08
  const x0 = w * m
  const y0 = h * m
  const x1 = w * (1 - m)
  const y1 = h * (1 - m)
  return [
    { x: x0, y: y0 },
    { x: x1, y: y0 },
    { x: x1, y: y1 },
    { x: x0, y: y1 },
  ]
}

export function outlineFromMask(maskIn: Uint8Array, w: number, h: number, detail: Detail): OutlineResult {
  const preset = DETAIL_PRESET[detail]
  let mask = countAndDropTiny(maskIn, w, h, 0.004)
  const ratio = foregroundRatio(mask)
  if (ratio < 0.012 || ratio > 0.94) {
    return {
      polygon: rectangle(w, h),
      warning: 'The background was not clear enough to trace, so this sheet is a rectangular card of the photo.',
      fallback: 'rectangle',
    }
  }
  const filled = fillHoles(mask, w, h)
  const minPart = Math.max(12, w * h * 0.01)
  const joinCap = Math.max(
    preset.maxClose,
    Math.round(Math.min(w, h) * (detail === 'detailed' ? 0.08 : detail === 'medium' ? 0.1 : 0.12)),
  )
  let radius = componentCount(filled, w, h, minPart) > 1 ? 1 : preset.smoothClose
  if (componentCount(filled, w, h, minPart) > 1) {
    while (radius < joinCap && componentCount(closeMask(filled, w, h, radius), w, h, minPart) > 1) {
      radius++
    }
  }
  mask = largestComponent(closeMask(filled, w, h, radius), w, h)
  if (foregroundRatio(mask) < 0.01) {
    return {
      polygon: rectangle(w, h),
      warning: 'The background was not clear enough to trace, so this sheet is a rectangular card of the photo.',
      fallback: 'rectangle',
    }
  }

  const contour = traceOuter(mask, w, h)
  let poly = contour
  let fallback: OutlineResult['fallback'] = 'none'
  if (poly.length >= 8) {
    poly = simplifyToCount(poly, Math.max(preset.target * 3, 36))
    poly = chaikin(poly)
    poly = simplifyToCount(poly, preset.target)
    poly = ensurePositiveArea(dedupe(poly, 0.8))
    let guard = 0
    while (selfIntersects(poly) && poly.length > 8 && guard < 6) {
      poly = ensurePositiveArea(simplifyToCount(poly, Math.max(6, poly.length - 2)))
      guard++
    }
    poly = preserveExtremes(contour, poly)
  }
  const area = Math.abs(signedArea(poly))
  const boxArea = w * h
  if (poly.length < 6 || selfIntersects(poly) || area < boxArea * 0.01) {
    poly = radialOutline(mask, w, h, preset.target)
    fallback = 'radial'
  }
  if (poly.length < 4 || selfIntersects(poly)) {
    return {
      polygon: rectangle(w, h),
      warning: 'The outline crossed itself, so this sheet is a rectangular card of the photo.',
      fallback: 'rectangle',
    }
  }
  return { polygon: ensurePositiveArea(poly), warning: undefined, fallback }
}

export function outlineFromRgba(
  rgba: Uint8ClampedArray,
  w: number,
  h: number,
  detail: Detail,
): OutlineResult {
  let best: Uint8Array | null = null
  let bestScore = Infinity
  for (const threshold of [36, 22, 58]) {
    const mask = foregroundMask(rgba, w, h, threshold)
    const ratio = foregroundRatio(mask)
    if (ratio < 0.012 || ratio > 0.94) continue
    const score = Math.abs(ratio - 0.28)
    if (score < bestScore) {
      bestScore = score
      best = mask
    }
  }
  if (!best) {
    return {
      polygon: rectangle(w, h),
      warning: 'The background was not clear enough to trace, so this sheet is a rectangular card of the photo.',
      fallback: 'rectangle',
    }
  }
  return outlineFromMask(best, w, h, detail)
}

/**
 * Inward unit normal for a y-down polygon with positive signed area
 * (interior sits to the right of each directed edge).
 */
export function inwardNormal(a: Vec2, b: Vec2): Vec2 {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const l = Math.hypot(dx, dy) || 1
  return { x: -dy / l, y: dx / l }
}

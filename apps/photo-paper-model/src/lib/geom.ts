export type Vec2 = { x: number; y: number }
export type Vec3 = { x: number; y: number; z: number }

export function sub(a: Vec2, b: Vec2): Vec2 {
  return { x: a.x - b.x, y: a.y - b.y }
}

export function add(a: Vec2, b: Vec2): Vec2 {
  return { x: a.x + b.x, y: a.y + b.y }
}

export function mul(a: Vec2, s: number): Vec2 {
  return { x: a.x * s, y: a.y * s }
}

export function dot(a: Vec2, b: Vec2): number {
  return a.x * b.x + a.y * b.y
}

export function cross(a: Vec2, b: Vec2): number {
  return a.x * b.y - a.y * b.x
}

export function len(a: Vec2): number {
  return Math.hypot(a.x, a.y)
}

export function dist(a: Vec2, b: Vec2): number {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

export function norm(a: Vec2): Vec2 {
  const l = len(a)
  if (l < 1e-9) return { x: 0, y: 0 }
  return { x: a.x / l, y: a.y / l }
}

export function lerp(a: Vec2, b: Vec2, t: number): Vec2 {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }
}

export function signedArea(poly: Vec2[]): number {
  let a = 0
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i]
    const q = poly[(i + 1) % poly.length]
    a += p.x * q.y - q.x * p.y
  }
  return a / 2
}

export function ensurePositiveArea(poly: Vec2[]): Vec2[] {
  if (poly.length < 3) return poly.slice()
  return signedArea(poly) < 0 ? poly.slice().reverse() : poly.slice()
}

export function dedupe(poly: Vec2[], min = 0.35): Vec2[] {
  const out: Vec2[] = []
  for (const p of poly) {
    const prev = out[out.length - 1]
    if (!prev || dist(prev, p) >= min) out.push(p)
  }
  if (out.length > 2 && dist(out[0], out[out.length - 1]) < min) out.pop()
  return out
}

export function bounds(poly: Vec2[]): { minX: number; minY: number; maxX: number; maxY: number } {
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  for (const p of poly) {
    minX = Math.min(minX, p.x)
    minY = Math.min(minY, p.y)
    maxX = Math.max(maxX, p.x)
    maxY = Math.max(maxY, p.y)
  }
  return { minX, minY, maxX, maxY }
}

/** Signed turn at vertex i, radians. Positive is a left turn in y-up, or a right turn in y-down. */
export function vertexTurn(poly: Vec2[], i: number): number {
  const n = poly.length
  const prev = poly[(i + n - 1) % n]
  const curr = poly[i]
  const next = poly[(i + 1) % n]
  const ax = curr.x - prev.x
  const ay = curr.y - prev.y
  const bx = next.x - curr.x
  const by = next.y - curr.y
  return Math.atan2(ax * by - ay * bx, ax * bx + ay * by)
}

export function pointLineDist(p: Vec2, a: Vec2, b: Vec2): number {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const l = Math.hypot(dx, dy)
  if (l < 1e-9) return dist(p, a)
  return Math.abs(dx * (a.y - p.y) - dy * (a.x - p.x)) / l
}

function orient(a: Vec2, b: Vec2, c: Vec2): number {
  return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)
}

function properIntersect(a: Vec2, b: Vec2, c: Vec2, d: Vec2): boolean {
  const o1 = orient(a, b, c)
  const o2 = orient(a, b, d)
  const o3 = orient(c, d, a)
  const o4 = orient(c, d, b)
  return o1 * o2 < 0 && o3 * o4 < 0
}

export function selfIntersects(poly: Vec2[]): boolean {
  const n = poly.length
  if (n < 4) return false
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (j === i + 1) continue
      if (i === 0 && j === n - 1) continue
      const a = poly[i]
      const b = poly[(i + 1) % n]
      const c = poly[j]
      const d = poly[(j + 1) % n]
      if (properIntersect(a, b, c, d)) return true
    }
  }
  return false
}

function rdpOpen(points: Vec2[], eps: number): Vec2[] {
  if (points.length < 3) return points.slice()
  const a = points[0]
  const b = points[points.length - 1]
  let maxD = 0
  let idx = 0
  for (let i = 1; i < points.length - 1; i++) {
    const d = pointLineDist(points[i], a, b)
    if (d > maxD) {
      maxD = d
      idx = i
    }
  }
  if (maxD > eps) {
    const left = rdpOpen(points.slice(0, idx + 1), eps)
    const right = rdpOpen(points.slice(idx), eps)
    return left.slice(0, -1).concat(right)
  }
  return [a, b]
}

export function rdpClosed(poly: Vec2[], eps: number): Vec2[] {
  if (poly.length < 5) return poly.slice()
  let maxD = 0
  let idx = 1
  for (let i = 1; i < poly.length; i++) {
    const d = dist(poly[0], poly[i])
    if (d > maxD) {
      maxD = d
      idx = i
    }
  }
  if (idx <= 0 || idx >= poly.length - 1) return poly.slice()
  const a = rdpOpen(poly.slice(0, idx + 1), eps)
  const b = rdpOpen([...poly.slice(idx), poly[0]], eps)
  const merged = a.slice(0, -1).concat(b.slice(0, -1))
  return dedupe(merged, 0.2)
}

export function simplifyToCount(poly: Vec2[], target: number): Vec2[] {
  const clean = dedupe(poly, 0.4)
  if (clean.length <= target) return clean
  let maxD = 1
  for (let i = 0; i < clean.length; i++) {
    maxD = Math.max(maxD, dist(clean[0], clean[i]))
  }
  let lo = 0
  let hi = maxD
  let best = clean
  for (let it = 0; it < 20; it++) {
    const mid = (lo + hi) / 2
    const s = dedupe(rdpClosed(clean, mid), 0.3)
    if (s.length > target) lo = mid
    else {
      if (s.length >= 6) best = s
      hi = mid
    }
  }
  if (best.length > target || best.length < 6) {
    const fallback = dedupe(rdpClosed(clean, Math.max(hi, 1)), 0.3)
    if (fallback.length >= 6 && fallback.length <= target) return fallback
  }
  return best.length >= 6 ? best : clean
}

export function chaikin(poly: Vec2[]): Vec2[] {
  const out: Vec2[] = []
  const n = poly.length
  for (let i = 0; i < n; i++) {
    const a = poly[i]
    const b = poly[(i + 1) % n]
    out.push(lerp(a, b, 0.25), lerp(a, b, 0.75))
  }
  return out
}

export function pointInTri(p: Vec2, a: Vec2, b: Vec2, c: Vec2): boolean {
  const c1 = cross(sub(b, a), sub(p, a))
  const c2 = cross(sub(c, b), sub(p, b))
  const c3 = cross(sub(a, c), sub(p, c))
  const hasNeg = c1 < -1e-8 || c2 < -1e-8 || c3 < -1e-8
  const hasPos = c1 > 1e-8 || c2 > 1e-8 || c3 > 1e-8
  return !(hasNeg && hasPos)
}

/** Ear-clip a CCW polygon (positive signed area). Returns index triples. */
export function triangulate(poly: Vec2[]): number[] {
  const n = poly.length
  const tris: number[] = []
  if (n < 3) return tris
  if (n === 3) return [0, 1, 2]
  const idx = poly.map((_, i) => i)
  let guard = 0
  while (idx.length > 3 && guard < n * n) {
    guard++
    let clipped = false
    for (let i = 0; i < idx.length; i++) {
      const i0 = idx[(i + idx.length - 1) % idx.length]
      const i1 = idx[i]
      const i2 = idx[(i + 1) % idx.length]
      const a = poly[i0]
      const b = poly[i1]
      const c = poly[i2]
      if (cross(sub(b, a), sub(c, b)) <= 1e-8) continue
      let ear = true
      for (const j of idx) {
        if (j === i0 || j === i1 || j === i2) continue
        if (pointInTri(poly[j], a, b, c)) {
          ear = false
          break
        }
      }
      if (!ear) continue
      tris.push(i0, i1, i2)
      idx.splice(i, 1)
      clipped = true
      break
    }
    if (!clipped) break
  }
  if (idx.length === 3) tris.push(idx[0], idx[1], idx[2])
  else if (tris.length === 0) {
    for (let i = 1; i < n - 1; i++) tris.push(0, i, i + 1)
  }
  return tris
}

export function rotateVec3(v: Vec3, axis: Vec3, angle: number): Vec3 {
  const c = Math.cos(angle)
  const s = Math.sin(angle)
  const d = v.x * axis.x + v.y * axis.y + v.z * axis.z
  const cx = axis.y * v.z - axis.z * v.y
  const cy = axis.z * v.x - axis.x * v.z
  const cz = axis.x * v.y - axis.y * v.x
  return {
    x: v.x * c + cx * s + axis.x * d * (1 - c),
    y: v.y * c + cy * s + axis.y * d * (1 - c),
    z: v.z * c + cz * s + axis.z * d * (1 - c),
  }
}

export function almost(a: number, b: number, eps = 1e-4): boolean {
  return Math.abs(a - b) <= eps
}

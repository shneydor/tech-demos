import { rotateVec3, type Vec2, type Vec3 } from './geom.ts'

export type FaceKind = 'front' | 'back' | 'side'

export type PosedFace = {
  id: string
  kind: FaceKind
  /** Wall index, matching polygon edge i → i+1. */
  edge?: number
  corners: Vec3[]
}

export type EdgeFrame = {
  length: number
  u: Vec2
  outward: Vec2
  inward: Vec2
  ax: number
  ay: number
}

export function edgeFrame(a: Vec2, b: Vec2): EdgeFrame {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const length = Math.hypot(dx, dy) || 1e-9
  const u = { x: dx / length, y: dy / length }
  // CCW y-up: interior is left, outward is right.
  const outward = { x: u.y, y: -u.x }
  const inward = { x: -u.y, y: u.x }
  return { length, u, outward, inward, ax: a.x, ay: a.y }
}

/**
 * Extruded prism. `poly` is CCW in y-up.
 * t = 1 is folded (front on z = 0, body toward −z).
 * t = 0 is the connected net in the z = 0 plane.
 * Positive rotation about the CCW edge axis swings the outward direction to −z.
 */
export function posePrism(poly: Vec2[], depth: number, t: number): PosedFace[] {
  const n = poly.length
  const theta = t * (Math.PI / 2)
  const faces: PosedFace[] = []
  const front: Vec3[] = poly.map((p) => ({ x: p.x, y: p.y, z: 0 }))
  faces.push({ id: 'front', kind: 'front', corners: front })

  const frames = poly.map((p, i) => edgeFrame(p, poly[(i + 1) % n]))

  for (let i = 0; i < n; i++) {
    const a = poly[i]
    const b = poly[(i + 1) % n]
    const f = frames[i]
    const axis = { x: f.u.x, y: f.u.y, z: 0 }
    const outward = { x: f.outward.x, y: f.outward.y, z: 0 }
    const nrm = rotateVec3(outward, axis, theta)
    const a3 = { x: a.x, y: a.y, z: 0 }
    const b3 = { x: b.x, y: b.y, z: 0 }
    const aFar = { x: a.x + nrm.x * depth, y: a.y + nrm.y * depth, z: nrm.z * depth }
    const bFar = { x: b.x + nrm.x * depth, y: b.y + nrm.y * depth, z: nrm.z * depth }
    faces.push({
      id: `side-${i}`,
      kind: 'side',
      edge: i,
      corners: [a3, aFar, bFar, b3],
    })
  }

  const f0 = frames[0]
  const axis0 = { x: f0.u.x, y: f0.u.y, z: 0 }
  const outward0 = { x: f0.outward.x, y: f0.outward.y, z: 0 }
  const nSide = rotateVec3(outward0, axis0, theta)
  const further = rotateVec3(nSide, axis0, theta)
  const hinge = {
    x: poly[0].x + nSide.x * depth,
    y: poly[0].y + nSide.y * depth,
    z: nSide.z * depth,
  }
  const back: Vec3[] = poly.map((p) => {
    const relX = (p.x - poly[0].x) * f0.u.x + (p.y - poly[0].y) * f0.u.y
    const relY = (p.x - poly[0].x) * f0.inward.x + (p.y - poly[0].y) * f0.inward.y
    return {
      x: hinge.x + relX * f0.u.x + relY * further.x,
      y: hinge.y + relX * f0.u.y + relY * further.y,
      z: hinge.z + relY * further.z,
    }
  })
  faces.push({ id: 'back', kind: 'back', corners: back })
  return faces
}

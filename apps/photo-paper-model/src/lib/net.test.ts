import { describe, expect, test } from 'bun:test'
import { ensurePositiveArea, selfIntersects, signedArea, vertexTurn, type Vec2 } from './geom.ts'
import {
  boxGap,
  contentRect,
  layoutPrism,
  pagesOverlap,
  piecesFit,
  worldBox,
} from './layout.ts'
import { foregroundMask, outlineFromRgba } from './mask.ts'
import { posePrism } from './pose.ts'
import { FOLD_DASH, renderPageSvg } from './svg-sheet.ts'

function cloudPoly(): Vec2[] {
  const pts: Vec2[] = []
  const n = 18
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (i / n) * Math.PI * 2
    const bump = i % 2 === 0 ? 16 : 0
    const r = 42 + bump
    pts.push({ x: 90 + r * Math.cos(a), y: 80 + r * Math.sin(a) })
  }
  return ensurePositiveArea(pts)
}

function labelsOf(pages: ReturnType<typeof layoutPrism>['pages']): string[] {
  return pages.flatMap((page) => page.pieces.flatMap((piece) => piece.labels.map((label) => label.text)))
}

describe('prism pose', () => {
  const square = [
    { x: 0, y: 0 },
    { x: 30, y: 0 },
    { x: 30, y: 30 },
    { x: 0, y: 30 },
  ]
  const depth = 8

  test('folded square matches the extrusion', () => {
    const faces = posePrism(square, depth, 1)
    const front = faces.find((face) => face.kind === 'front')
    const back = faces.find((face) => face.kind === 'back')
    expect(front?.corners.every((p) => Math.abs(p.z) < 1e-6)).toBe(true)
    square.forEach((p, i) => {
      const b = back?.corners[i]
      expect(b).toBeDefined()
      expect(Math.abs((b?.x ?? 0) - p.x)).toBeLessThan(1e-4)
      expect(Math.abs((b?.y ?? 0) - p.y)).toBeLessThan(1e-4)
      expect(Math.abs((b?.z ?? 0) + depth)).toBeLessThan(1e-4)
    })
    const side0 = faces.find((face) => face.edge === 0)
    expect(side0?.corners[1].z).toBeCloseTo(-depth, 4)
    expect(side0?.corners[2].z).toBeCloseTo(-depth, 4)
    expect(side0?.corners[1].x).toBeCloseTo(0, 4)
    expect(side0?.corners[2].x).toBeCloseTo(30, 4)
  })

  test('flat net is coplanar and a rotated diamond still closes', () => {
    const flat = posePrism(square, depth, 0)
    for (const face of flat) {
      for (const p of face.corners) expect(Math.abs(p.z)).toBeLessThan(1e-6)
    }
    const diamond = ensurePositiveArea([
      { x: 0, y: 24 },
      { x: 18, y: 0 },
      { x: 0, y: -20 },
      { x: -22, y: 2 },
    ])
    const posed = posePrism(diamond, 6, 1)
    const back = posed.find((face) => face.kind === 'back')
    diamond.forEach((p, i) => {
      expect(back?.corners[i].x).toBeCloseTo(p.x, 3)
      expect(back?.corners[i].y).toBeCloseTo(p.y, 3)
      expect(back?.corners[i].z).toBeCloseTo(-6, 3)
    })
  })
})

describe('printable net', () => {
  test('cloud sample packs on A4 without overlaps', () => {
    const poly = cloudPoly()
    const colors = poly.map((_, i) => (i % 2 === 0 ? '#55BB6A' : '#A7EB20'))
    const layout = layoutPrism(poly, colors, 'a4')
    expect(layout.pages.length).toBeGreaterThan(0)
    expect(pagesOverlap(layout.pages)).toBe(false)
    expect(piecesFit(layout.pages, 'a4')).toBe(true)
    const numbers = poly.map((_, i) => String(i + 1))
    const front = layout.pages.flatMap((page) => page.pieces).find((piece) => piece.title === 'Front')
    const back = layout.pages.flatMap((page) => page.pieces).find((piece) => piece.title === 'Back')
    expect(front).toBeDefined()
    expect(back).toBeDefined()
    const placed = layout.pixelPoly
    for (let i = 0; i < placed.length; i++) {
      const n = String(i + 1)
      expect(labelsOf(layout.pages).filter((text) => text === n).length).toBeGreaterThanOrEqual(2)
    }
    expect(front && front.labels.length).toBeGreaterThan(3)
    expect(back && back.labels.length).toBeGreaterThan(3)
    expect(numbers.length).toBe(placed.length)
    const seams = layout.pages.flatMap((page) => page.pieces.flatMap((piece) => piece.folds))
    expect(seams.some((fold) => fold.role === 'seam' && fold.kind === 'mountain')).toBe(true)
    expect(seams.some((fold) => fold.role === 'tab' && fold.kind === 'valley')).toBe(true)
    for (const page of layout.pages) {
      const boxes = page.pieces.map(worldBox)
      for (let i = 0; i < boxes.length; i++) {
        for (let j = i + 1; j < boxes.length; j++) {
          expect(boxGap(boxes[i], boxes[j])).toBeGreaterThanOrEqual(2)
        }
        const box = contentRect('a4', page.pageIndex)
        expect(boxes[i].x).toBeGreaterThanOrEqual(box.x - 0.3)
        expect(boxes[i].y).toBeGreaterThanOrEqual(box.y - 0.3)
        expect(boxes[i].x + boxes[i].w).toBeLessThanOrEqual(box.x + box.w + 0.3)
        expect(boxes[i].y + boxes[i].h).toBeLessThanOrEqual(box.y + box.h + 0.3)
      }
    }
    const svg = renderPageSvg(
      layout.pages[0],
      {
        photoUrl: 'data:image/png;base64,aaaa',
        photoWidth: 180,
        photoHeight: 160,
        scale: layout.scale,
        logoUrl: 'data:image/png;base64,bbbb',
        paper: 'a4',
      },
      layout.pages.length,
      'view',
    )
    expect(svg).toContain('Folded by Automat-it')
    expect(svg).toContain(`stroke-dasharray="${FOLD_DASH.mountain}"`)
    expect(svg).toContain(`stroke-dasharray="${FOLD_DASH.valley}"`)
    expect(svg).toContain('#D8D6D6')
    expect(svg).toContain('automat-it.com')
  })

  test('a reflex corner becomes a valley seam', () => {
    const pts: Vec2[] = []
    const count = 14
    for (let i = 0; i < count; i++) {
      const angle = -Math.PI / 2 + (i / count) * Math.PI * 2
      const radius = i === 7 ? 22 : 48
      pts.push({ x: 90 + radius * Math.cos(angle), y: 90 + radius * Math.sin(angle) })
    }
    const poly = ensurePositiveArea(pts)
    expect(selfIntersects(poly)).toBe(false)
    expect(poly.some((_, i) => vertexTurn(poly, i) < -0.2)).toBe(true)
    const layout = layoutPrism(poly, poly.map(() => '#78D04B'), 'letter')
    expect(pagesOverlap(layout.pages)).toBe(false)
    expect(piecesFit(layout.pages, 'letter')).toBe(true)
    const seams = layout.pages.flatMap((page) =>
      page.pieces.flatMap((piece) => piece.folds.filter((fold) => fold.role === 'seam')),
    )
    expect(seams.some((fold) => fold.kind === 'valley')).toBe(true)
    expect(seams.some((fold) => fold.kind === 'mountain')).toBe(true)
  })

  test('a filled disc becomes a simple outline and a sane net', () => {
    const w = 96
    const h = 96
    const rgba = new Uint8ClampedArray(w * h * 4)
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const o = (y * w + x) * 4
        const inside = (x - 48) ** 2 + (y - 46) ** 2 < 28 ** 2
        rgba[o] = inside ? 85 : 255
        rgba[o + 1] = inside ? 187 : 255
        rgba[o + 2] = inside ? 106 : 255
        rgba[o + 3] = 255
      }
    }
    const mask = foregroundMask(rgba, w, h, 36)
    expect(mask.some((v) => v === 1)).toBe(true)
    const outline = outlineFromRgba(rgba, w, h, 'medium')
    expect(outline.fallback).toBe('none')
    expect(outline.polygon.length).toBeGreaterThanOrEqual(8)
    expect(outline.polygon.length).toBeLessThanOrEqual(24)
    expect(selfIntersects(outline.polygon)).toBe(false)
    expect(Math.abs(signedArea(outline.polygon))).toBeGreaterThan(28 * 28 * 1.4)
    const simple = outlineFromRgba(rgba, w, h, 'simple')
    const detailed = outlineFromRgba(rgba, w, h, 'detailed')
    expect(simple.polygon.length).toBeLessThan(detailed.polygon.length)
    const layout = layoutPrism(
      outline.polygon,
      outline.polygon.map(() => '#55BB6A'),
      'a4',
    )
    expect(pagesOverlap(layout.pages)).toBe(false)
    expect(piecesFit(layout.pages, 'a4')).toBe(true)
    expect(layout.depthPx * layout.scale).toBeCloseTo(18, 5)
  })
})

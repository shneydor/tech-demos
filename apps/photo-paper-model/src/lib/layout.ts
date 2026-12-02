import { dist, signedArea, vertexTurn, type Vec2 } from './geom.ts'
import { inwardNormal } from './mask.ts'

export type PaperId = 'a4' | 'letter'

export const PAPERS: Record<PaperId, { width: number; height: number; label: string }> = {
  a4: { width: 210, height: 297, label: 'A4' },
  letter: { width: 215.9, height: 279.4, label: 'US Letter' },
}

const MARGIN = 10
const HEADER = 16
const FOOTER = 12
const INTRO = 50
const GAP = 4
const WALL_MM = 18
const TAB_MM = 7

export type Pt = { x: number; y: number }

export type DrawPoly = {
  points: Pt[]
  fill: string
  /** Caps stroke their own outline. Wall fills are stroked via `cuts`. */
  stroke: 'cut' | 'none'
}

export type FoldLine = {
  a: Pt
  b: Pt
  kind: 'mountain' | 'valley'
  role: 'tab' | 'seam'
}

export type CutLine = { a: Pt; b: Pt }

export type SheetLabel = {
  x: number
  y: number
  text: string
  size: number
  anchor: 'middle' | 'start'
}

export type BBox = { x: number; y: number; w: number; h: number }

export type SheetPiece = {
  part: number
  title: string
  translate: Pt
  polys: DrawPoly[]
  folds: FoldLine[]
  cuts: CutLine[]
  labels: SheetLabel[]
  badge: { x: number; y: number; text: string }
  photo: 'front' | 'back' | null
  bbox: BBox
}

export type Sheet = {
  width: number
  height: number
  pageIndex: number
  showIntro: boolean
  pieces: SheetPiece[]
}

export type LayoutResult = {
  pages: Sheet[]
  scale: number
  depthPx: number
  pixelPoly: Vec2[]
  mathPoly: Vec2[]
  edgeColors: string[]
}

export function contentRect(paper: PaperId, pageIndex: number): BBox {
  const spec = PAPERS[paper]
  const top = MARGIN + HEADER + (pageIndex === 0 ? INTRO : 0)
  const bottom = spec.height - MARGIN - FOOTER
  return {
    x: MARGIN,
    y: top,
    w: spec.width - MARGIN * 2,
    h: bottom - top,
  }
}

export function worldBox(piece: SheetPiece): BBox {
  return {
    x: piece.translate.x + piece.bbox.x,
    y: piece.translate.y + piece.bbox.y,
    w: piece.bbox.w,
    h: piece.bbox.h,
  }
}

export function boxGap(a: BBox, b: BBox): number {
  const gapX = a.x + a.w <= b.x ? b.x - (a.x + a.w) : b.x + b.w <= a.x ? a.x - (b.x + b.w) : 0
  const gapY = a.y + a.h <= b.y ? b.y - (a.y + a.h) : b.y + b.h <= a.y ? a.y - (b.y + b.h) : 0
  if (gapX === 0 && gapY === 0) return 0
  if (gapX === 0) return gapY
  if (gapY === 0) return gapX
  return Math.hypot(gapX, gapY)
}

export function pagesOverlap(pages: Sheet[]): boolean {
  for (const page of pages) {
    const boxes = page.pieces.map(worldBox)
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        if (boxGap(boxes[i], boxes[j]) < 2) return true
      }
    }
  }
  return false
}

export function piecesFit(pages: Sheet[], paper: PaperId): boolean {
  for (const page of pages) {
    const box = contentRect(paper, page.pageIndex)
    for (const piece of page.pieces) {
      const w = worldBox(piece)
      if (w.x < box.x - 0.25 || w.y < box.y - 0.25) return false
      if (w.x + w.w > box.x + box.w + 0.25) return false
      if (w.y + w.h > box.y + box.h + 0.25) return false
    }
  }
  return true
}

function trap(a: Pt, b: Pt, outward: Pt, height: number): Pt[] | null {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const edge = Math.hypot(dx, dy)
  if (edge < 3.2) return null
  const u = { x: dx / edge, y: dy / edge }
  const inset = Math.min(edge * 0.16, 4.5)
  const tip = Math.min(edge * 0.2, 5.5)
  if (edge - 2 * inset < 2.2) return null
  return [
    { x: a.x + u.x * inset, y: a.y + u.y * inset },
    { x: b.x - u.x * inset, y: b.y - u.y * inset },
    {
      x: b.x - u.x * (inset + tip) + outward.x * height,
      y: b.y - u.y * (inset + tip) + outward.y * height,
    },
    {
      x: a.x + u.x * (inset + tip) + outward.x * height,
      y: a.y + u.y * (inset + tip) + outward.y * height,
    },
  ]
}

function centroid(pts: Pt[]): Pt {
  let x = 0
  let y = 0
  for (const p of pts) {
    x += p.x
    y += p.y
  }
  return { x: x / pts.length, y: y / pts.length }
}

function expand(box: BBox, x: number, y: number): BBox {
  if (!Number.isFinite(box.x)) return { x, y, w: 0, h: 0 }
  const minX = Math.min(box.x, x)
  const minY = Math.min(box.y, y)
  const maxX = Math.max(box.x + box.w, x)
  const maxY = Math.max(box.y + box.h, y)
  return { x: minX, y: minY, w: maxX - minX, h: maxY - minY }
}

function emptyBox(): BBox {
  return { x: Infinity, y: Infinity, w: -Infinity, h: -Infinity }
}

function measureGeometry(piece: Omit<SheetPiece, 'bbox'>, includeBadge: boolean): BBox {
  let box = emptyBox()
  const add = (x: number, y: number) => {
    box = expand(box, x, y)
  }
  for (const poly of piece.polys) for (const p of poly.points) add(p.x, p.y)
  for (const fold of piece.folds) {
    add(fold.a.x, fold.a.y)
    add(fold.b.x, fold.b.y)
  }
  for (const cut of piece.cuts) {
    add(cut.a.x, cut.a.y)
    add(cut.b.x, cut.b.y)
  }
  for (const label of piece.labels) {
    const w = Math.max(3.4, label.text.length * label.size * 0.62)
    const h = label.size
    if (label.anchor === 'middle') {
      add(label.x - w / 2, label.y - h * 0.75)
      add(label.x + w / 2, label.y + h * 0.4)
    } else {
      add(label.x, label.y - h * 0.75)
      add(label.x + w, label.y + h * 0.4)
    }
  }
  if (includeBadge) {
    add(piece.badge.x - 3.8, piece.badge.y - 3.8)
    add(piece.badge.x + 4 + piece.title.length * 2.45, piece.badge.y + 3.8)
  }
  if (!Number.isFinite(box.x)) return { x: 0, y: 0, w: 1, h: 1 }
  const pad = 0.8
  return { x: box.x - pad, y: box.y - pad, w: box.w + pad * 2, h: box.h + pad * 2 }
}

function withBadge(
  piece: Omit<SheetPiece, 'bbox' | 'part' | 'title' | 'badge'>,
  part: number,
  title: string,
): SheetPiece {
  const draft: Omit<SheetPiece, 'bbox'> = {
    ...piece,
    part,
    title,
    badge: { x: 0, y: 0, text: String(part) },
  }
  const bare = measureGeometry(draft, false)
  const badge = { x: bare.x + 4, y: bare.y - 6.4, text: String(part) }
  const next = { ...draft, badge }
  return { ...next, bbox: measureGeometry(next, true) }
}

function printableColor(hex: string): string {
  const h = hex.replace('#', '')
  if (h.length !== 6) return '#b7b7b2'
  const r = parseInt(h.slice(0, 2), 16)
  const g = parseInt(h.slice(2, 4), 16)
  const b = parseInt(h.slice(4, 6), 16)
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return '#b7b7b2'
  const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255
  if (lum < 0.9) return `#${h}`
  const mix = (c: number, t: number) => Math.round(c + (t - c) * 0.45)
  const rr = mix(r, 150)
  const gg = mix(g, 158)
  const bb = mix(b, 148)
  return `#${rr.toString(16).padStart(2, '0')}${gg.toString(16).padStart(2, '0')}${bb.toString(16).padStart(2, '0')}`
}

function addTab(
  polys: DrawPoly[],
  folds: FoldLine[],
  cuts: CutLine[],
  labels: SheetLabel[],
  a: Pt,
  b: Pt,
  outward: Pt,
  text: string,
) {
  const tab = trap(a, b, outward, TAB_MM)
  if (!tab) {
    cuts.push({ a, b })
    return
  }
  polys.push({ points: tab, fill: '#D8D6D6', stroke: 'none' })
  folds.push({ a: tab[0], b: tab[1], kind: 'valley', role: 'tab' })
  cuts.push({ a, b: tab[0] })
  cuts.push({ a: tab[1], b })
  cuts.push({ a: tab[1], b: tab[2] })
  cuts.push({ a: tab[2], b: tab[3] })
  cuts.push({ a: tab[3], b: tab[0] })
  const c = centroid(tab)
  labels.push({ x: c.x, y: c.y + 0.7, text, size: 3, anchor: 'middle' })
}

function capPiece(pixel: Vec2[], scale: number, photo: 'front' | 'back'): Omit<SheetPiece, 'bbox' | 'part' | 'title' | 'badge'> {
  const pts = pixel.map((p) => ({ x: p.x * scale, y: p.y * scale }))
  const candidates: Array<SheetLabel & { edge: number }> = []
  for (let i = 0; i < pixel.length; i++) {
    const a = pts[i]
    const b = pts[(i + 1) % pixel.length]
    const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
    const inn = inwardNormal(pixel[i], pixel[(i + 1) % pixel.length])
    const edge = dist(a, b)
    if (edge < 12) continue
    const inset = Math.min(6.5, Math.max(3.2, edge * 0.28))
    candidates.push({
      x: mid.x + inn.x * inset,
      y: mid.y + inn.y * inset,
      text: String(i + 1),
      size: 3.1,
      anchor: 'middle',
      edge,
    })
  }
  candidates.sort((a, b) => b.edge - a.edge)
  const labels: SheetLabel[] = []
  for (const candidate of candidates) {
    const crowded = labels.some((label) => Math.hypot(label.x - candidate.x, label.y - candidate.y) < 6)
    if (crowded) continue
    labels.push({
      x: candidate.x,
      y: candidate.y,
      text: candidate.text,
      size: candidate.size,
      anchor: 'middle',
    })
  }
  return {
    translate: { x: 0, y: 0 },
    polys: [{ points: pts, fill: '#ffffff', stroke: 'cut' }],
    folds: [],
    cuts: [],
    labels,
    photo,
  }
}

function wallPieces(
  pixel: Vec2[],
  scale: number,
  colors: string[],
  contentW: number,
): Array<Omit<SheetPiece, 'bbox' | 'part' | 'title' | 'badge'>> {
  const n = pixel.length
  const depth = WALL_MM
  const edges = pixel.map((p, i) => dist(p, pixel[(i + 1) % n]) * scale)
  const turns = pixel.map((_, i) => vertexTurn(pixel, i))
  const segments: number[][] = []
  let current: number[] = []
  let acc = 0
  const maxW = Math.max(40, contentW - 8)
  for (let i = 0; i < n; i++) {
    if (current.length && acc + edges[i] > maxW) {
      segments.push(current)
      current = []
      acc = 0
    }
    current.push(i)
    acc += edges[i]
  }
  if (current.length) segments.push(current)

  return segments.map((seg, s) => {
    const polys: DrawPoly[] = []
    const folds: FoldLine[] = []
    const cuts: CutLine[] = []
    const labels: SheetLabel[] = []
    let x = 0
    const joinCount = segments.length
    seg.forEach((edgeIndex, k) => {
      const w = Math.max(edges[edgeIndex], 0.8)
      const rect = [
        { x, y: 0 },
        { x: x + w, y: 0 },
        { x: x + w, y: depth },
        { x, y: depth },
      ]
      polys.push({
        points: rect,
        fill: printableColor(colors[edgeIndex] || '#c5c8c2'),
        stroke: 'none',
      })
      addTab(polys, folds, cuts, labels, rect[0], rect[1], { x: 0, y: -1 }, String(edgeIndex + 1))
      addTab(polys, folds, cuts, labels, rect[3], rect[2], { x: 0, y: 1 }, String(edgeIndex + 1))
      if (k === 0) cuts.push({ a: rect[0], b: rect[3] })
      if (k < seg.length - 1) {
        const vertex = (edgeIndex + 1) % n
        folds.push({
          a: { x: x + w, y: 0 },
          b: { x: x + w, y: depth },
          kind: turns[vertex] >= 0 ? 'mountain' : 'valley',
          role: 'seam',
        })
      }
      x += w
    })
    const rightLabel = joinCount === 1 ? 'J' : `J${s + 1}`
    const leftLabel = joinCount === 1 ? 'J' : s === 0 ? `J${joinCount}` : `J${s}`
    addTab(polys, folds, cuts, labels, { x, y: 0 }, { x, y: depth }, { x: 1, y: 0 }, rightLabel)
    labels.push({ x: 2.6, y: depth / 2 + 1, text: leftLabel, size: 3.1, anchor: 'start' })
    return { translate: { x: 0, y: 0 }, polys, folds, cuts, labels, photo: null }
  })
}

function pack(pieces: SheetPiece[], paper: PaperId): Sheet[] | null {
  const spec = PAPERS[paper]
  const later = contentRect(paper, 1)
  for (const piece of pieces) {
    if (piece.bbox.w > later.w + 0.4 || piece.bbox.h > later.h + 0.4) return null
  }
  const pages: Sheet[] = []
  let pageIndex = -1
  let box = later
  let cursorX = 0
  let cursorY = 0
  let shelfH = 0
  const newPage = () => {
    pageIndex += 1
    box = contentRect(paper, pageIndex)
    cursorX = box.x
    cursorY = box.y
    shelfH = 0
    pages.push({
      width: spec.width,
      height: spec.height,
      pageIndex,
      showIntro: pageIndex === 0,
      pieces: [],
    })
  }
  newPage()
  for (const piece of pieces) {
    const pw = piece.bbox.w
    const ph = piece.bbox.h
    if (cursorX > box.x && cursorX + pw > box.x + box.w + 0.2) {
      cursorX = box.x
      cursorY += shelfH + GAP
      shelfH = 0
    }
    if (cursorY + ph > box.y + box.h + 0.2) newPage()
    pages[pages.length - 1].pieces.push({
      ...piece,
      translate: { x: cursorX - piece.bbox.x, y: cursorY - piece.bbox.y },
    })
    cursorX += pw + GAP
    shelfH = Math.max(shelfH, ph)
  }
  return pages
}

export function layoutPrism(pixelIn: Vec2[], edgeColorsIn: string[], paper: PaperId): LayoutResult {
  let pixel = pixelIn.slice()
  let edgeColors =
    edgeColorsIn.length === pixel.length ? edgeColorsIn.slice() : pixel.map(() => '#c5c8c2')
  const mathTry = pixel.map((p) => ({ x: p.x, y: -p.y }))
  if (signedArea(mathTry) < 0) {
    pixel.reverse()
    edgeColors.reverse()
  }
  const mathPoly = pixel.map((p) => ({ x: p.x, y: -p.y }))
  const box = contentRect(paper, 0)
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  let maxEdge = 1
  for (let i = 0; i < pixel.length; i++) {
    const p = pixel[i]
    const q = pixel[(i + 1) % pixel.length]
    minX = Math.min(minX, p.x)
    minY = Math.min(minY, p.y)
    maxX = Math.max(maxX, p.x)
    maxY = Math.max(maxY, p.y)
    maxEdge = Math.max(maxEdge, dist(p, q))
  }
  const maxDim = Math.max(maxX - minX, maxY - minY, 1)
  let scale = Math.min((box.w - 18) / maxDim, (box.h - 20) / maxDim, (box.w - 20) / maxEdge)
  if (!Number.isFinite(scale) || scale <= 0) scale = 0.2

  const assemble = (sc: number) => {
    const walls = wallPieces(pixel, sc, edgeColors, box.w)
    return [
      withBadge(capPiece(pixel, sc, 'front'), 1, 'Front'),
      withBadge(capPiece(pixel, sc, 'back'), 2, 'Back'),
      ...walls.map((wall, i) => withBadge(wall, 3 + i, walls.length === 1 ? 'Wall' : `Wall ${i + 1}`)),
    ]
  }

  let pieces = assemble(scale)
  let pages = pack(pieces, paper)
  let guard = 0
  while (guard < 12 && (!pages || pagesOverlap(pages) || !piecesFit(pages, paper))) {
    scale *= 0.88
    pieces = assemble(scale)
    pages = pack(pieces, paper)
    guard++
  }

  return {
    pages: pages ?? [],
    scale,
    depthPx: WALL_MM / scale,
    pixelPoly: pixel,
    mathPoly,
    edgeColors,
  }
}

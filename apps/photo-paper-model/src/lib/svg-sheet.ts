import { PAPERS, type PaperId, type Sheet, type SheetPiece } from './layout.ts'

export type SheetAssets = {
  photoUrl: string
  photoWidth: number
  photoHeight: number
  scale: number
  logoUrl: string
  paper: PaperId
}

const MOUNTAIN = '2.2 1.3'
const VALLEY = '2.4 1.05 0.35 1.05'

function fmt(n: number): string {
  return (Math.round(n * 100) / 100).toString()
}

function esc(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

function points(pts: Array<{ x: number; y: number }>): string {
  return pts.map((p) => `${fmt(p.x)},${fmt(p.y)}`).join(' ')
}

function pieceMarkup(piece: SheetPiece, assets: SheetAssets, clipId: string): string {
  const photoW = assets.photoWidth * assets.scale
  const photoH = assets.photoHeight * assets.scale
  const clip = piece.photo ? piece.polys.find((p) => p.stroke === 'cut') : undefined
  const parts: string[] = [`<g transform="translate(${fmt(piece.translate.x)} ${fmt(piece.translate.y)})">`]
  if (clip && piece.photo) {
    parts.push(`<polygon points="${points(clip.points)}" fill="#ffffff"/>`)
    parts.push(`<clipPath id="${clipId}"><polygon points="${points(clip.points)}"/></clipPath>`)
    parts.push(
      `<image href="${assets.photoUrl}" x="0" y="0" width="${fmt(photoW)}" height="${fmt(photoH)}" clip-path="url(#${clipId})" preserveAspectRatio="none"/>`,
    )
    if (piece.photo === 'back') {
      parts.push(`<polygon points="${points(clip.points)}" fill="rgba(17,17,17,0.42)"/>`)
    }
  }
  for (const poly of piece.polys) {
    if (clip && poly === clip) {
      parts.push(
        `<polygon points="${points(poly.points)}" fill="none" stroke="#111111" stroke-width="0.45" stroke-linejoin="round"/>`,
      )
      continue
    }
    const stroke = poly.stroke === 'cut' ? ` stroke="#111111" stroke-width="0.45" stroke-linejoin="round"` : ''
    parts.push(`<polygon points="${points(poly.points)}" fill="${poly.fill}"${stroke}/>`)
  }
  for (const cut of piece.cuts) {
    parts.push(
      `<line x1="${fmt(cut.a.x)}" y1="${fmt(cut.a.y)}" x2="${fmt(cut.b.x)}" y2="${fmt(cut.b.y)}" stroke="#111111" stroke-width="0.4" stroke-linecap="round"/>`,
    )
  }
  for (const fold of piece.folds) {
    const dash = fold.kind === 'mountain' ? MOUNTAIN : VALLEY
    parts.push(
      `<line x1="${fmt(fold.a.x)}" y1="${fmt(fold.a.y)}" x2="${fmt(fold.b.x)}" y2="${fmt(fold.b.y)}" fill="none" stroke="#111111" stroke-width="0.32" stroke-dasharray="${dash}" stroke-linecap="round"/>`,
    )
  }
  parts.push(
    `<circle cx="${fmt(piece.badge.x)}" cy="${fmt(piece.badge.y)}" r="3.3" fill="#A7EB20" stroke="#111111" stroke-width="0.25"/>`,
  )
  parts.push(
    `<text x="${fmt(piece.badge.x)}" y="${fmt(piece.badge.y + 1.05)}" text-anchor="middle" font-family="Poppins, Helvetica, Arial, sans-serif" font-size="3.1" font-weight="700" fill="#111111">${esc(piece.badge.text)}</text>`,
  )
  parts.push(
    `<text x="${fmt(piece.badge.x + 4.6)}" y="${fmt(piece.badge.y + 1.1)}" font-family="Poppins, Helvetica, Arial, sans-serif" font-size="3.2" font-weight="600" fill="#111111">${esc(piece.title)}</text>`,
  )
  for (const label of piece.labels) {
    parts.push(
      `<text x="${fmt(label.x)}" y="${fmt(label.y)}" text-anchor="${label.anchor}" font-family="Poppins, Helvetica, Arial, sans-serif" font-size="${fmt(label.size)}" font-weight="700" fill="#111111" stroke="#ffffff" stroke-width="0.55" paint-order="stroke">${esc(label.text)}</text>`,
    )
  }
  parts.push('</g>')
  return parts.join('')
}

function header(sheet: Sheet, assets: SheetAssets, pageCount: number): string {
  const y = 8
  return [
    `<rect x="10" y="8" width="34" height="9.6" fill="#ffffff"/>`,
    `<image href="${assets.logoUrl}" x="10" y="8" width="34" height="9.6" preserveAspectRatio="xMidYMid meet"/>`,
    `<text x="47" y="${y + 4.2}" font-family="Poppins, Helvetica, Arial, sans-serif" font-size="4.4" font-weight="700" fill="#111111">Photo paper model</text>`,
    `<text x="47" y="${y + 8.4}" font-family="Poppins, Helvetica, Arial, sans-serif" font-size="2.7" fill="#666666">${esc(PAPERS[assets.paper].label)} · page ${sheet.pageIndex + 1} of ${pageCount}</text>`,
    `<rect x="10" y="19.2" width="${fmt(sheet.width - 20)}" height="0.7" fill="#A7EB20"/>`,
  ].join('')
}

function intro(): string {
  const lines = [
    '1. Cut the solid lines. Keep every grey tab.',
    '2. Dash-dot is a valley fold. Crease each tab onto the blank side.',
    '3. Dashed is a mountain fold. The printed side makes the ridge.',
    '4. Glue tab n to edge n on the front, and again on the back.',
    '5. Glue each J tab to the J with the same mark. That closes the wall.',
  ]
  const legend = [
    `<text x="10" y="26.5" font-family="Poppins, Helvetica, Arial, sans-serif" font-size="3.1" font-weight="700" fill="#111111">Legend</text>`,
    `<line x1="24" y1="25.4" x2="40" y2="25.4" stroke="#111111" stroke-width="0.45"/>`,
    `<text x="42" y="26.6" font-family="Poppins, Helvetica, Arial, sans-serif" font-size="2.7" fill="#111111">Cut</text>`,
    `<line x1="54" y1="25.4" x2="70" y2="25.4" stroke="#111111" stroke-width="0.35" stroke-dasharray="${MOUNTAIN}"/>`,
    `<text x="72" y="26.6" font-family="Poppins, Helvetica, Arial, sans-serif" font-size="2.7" fill="#111111">Mountain</text>`,
    `<line x1="96" y1="25.4" x2="112" y2="25.4" stroke="#111111" stroke-width="0.35" stroke-dasharray="${VALLEY}"/>`,
    `<text x="114" y="26.6" font-family="Poppins, Helvetica, Arial, sans-serif" font-size="2.7" fill="#111111">Valley</text>`,
    `<rect x="132" y="23.2" width="8" height="4.2" fill="#D8D6D6" stroke="#111111" stroke-width="0.25"/>`,
    `<text x="142" y="26.6" font-family="Poppins, Helvetica, Arial, sans-serif" font-size="2.7" fill="#111111">Glue tab</text>`,
  ]
  const steps = lines.map(
    (line, i) =>
      `<text x="10" y="${32 + i * 4.3}" font-family="Poppins, Helvetica, Arial, sans-serif" font-size="2.8" fill="#111111">${esc(line)}</text>`,
  )
  return legend.join('') + steps.join('')
}

function footer(sheet: Sheet): string {
  const y = sheet.height - 10
  return [
    `<rect x="10" y="${fmt(y - 3.2)}" width="${fmt(sheet.width - 20)}" height="0.5" fill="#A7EB20"/>`,
    `<text x="10" y="${fmt(y)}" font-family="Poppins, Helvetica, Arial, sans-serif" font-size="3.1" font-weight="700" fill="#111111">Folded by Automat-it</text>`,
    `<text x="${fmt(sheet.width / 2)}" y="${fmt(y)}" text-anchor="middle" font-family="Poppins, Helvetica, Arial, sans-serif" font-size="2.7" fill="#666666">automat-it.com</text>`,
    `<text x="${fmt(sheet.width - 10)}" y="${fmt(y)}" text-anchor="end" font-family="Poppins, Helvetica, Arial, sans-serif" font-size="2.7" fill="#666666">${sheet.pageIndex + 1}</text>`,
  ].join('')
}

export function renderPageSvg(
  sheet: Sheet,
  assets: SheetAssets,
  pageCount: number,
  mode: 'view' | 'raster',
): string {
  const size =
    mode === 'raster'
      ? `width="${Math.round(sheet.width * 4)}" height="${Math.round(sheet.height * 4)}"`
      : `width="${fmt(sheet.width)}mm" height="${fmt(sheet.height)}mm"`
  const body = [
    `<rect width="${fmt(sheet.width)}" height="${fmt(sheet.height)}" fill="#ffffff"/>`,
    header(sheet, assets, pageCount),
    sheet.showIntro ? intro() : '',
    ...sheet.pieces.map((piece, i) => pieceMarkup(piece, assets, `clip-${sheet.pageIndex}-${i}`)),
    footer(sheet),
  ].join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" ${size} viewBox="0 0 ${fmt(sheet.width)} ${fmt(sheet.height)}">${body}</svg>`
}

export function renderStackSvg(pages: Sheet[], assets: SheetAssets): string {
  const gap = 8
  const width = pages[0]?.width ?? PAPERS[assets.paper].width
  const height = pages.reduce((sum, page) => sum + page.height, 0) + gap * Math.max(0, pages.length - 1)
  const groups = pages
    .map((page, index) => {
      const inner = renderPageSvg(page, assets, pages.length, 'view')
      const start = inner.indexOf('>', inner.indexOf('<svg'))
      const end = inner.lastIndexOf('</svg>')
      const body = inner.slice(start + 1, end)
      const y = pages.slice(0, index).reduce((sum, p) => sum + p.height + gap, 0)
      return `<g transform="translate(0 ${fmt(y)})">${body}</g>`
    })
    .join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${fmt(width)} ${fmt(height)}" width="${fmt(width)}mm" height="${fmt(height)}mm">${groups}</svg>`
}

export const FOLD_DASH = { mountain: MOUNTAIN, valley: VALLEY }

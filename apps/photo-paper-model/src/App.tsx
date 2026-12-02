import { useEffect, useMemo, useRef, useState } from 'react'
import logoAsset from './assets/automat-it.png'
import { buildFromRgba, canvasPixels, type BuiltModel } from './lib/build.ts'
import { PAPERS, type PaperId } from './lib/layout.ts'
import { DETAIL_PRESET, type Detail } from './lib/mask.ts'
import { downloadPdf } from './lib/pdf.ts'
import { drawCloud, drawImageFit, drawRocket, loadImage, wordmarkCanvas } from './lib/samples.ts'
import { renderPageSvg, renderStackSvg, type SheetAssets } from './lib/svg-sheet.ts'
import { PaperPreview } from './preview/PaperPreview.tsx'

const POST = 'https://x.com/nutlope/status/2127808620859388061'
const SITE = 'https://www.automat-it.com/'

type SampleId = 'logo' | 'cloud' | 'rocket'

const SAMPLE_LABEL: Record<SampleId, string> = {
  logo: 'Automat-it logo',
  cloud: 'Paper cloud',
  rocket: 'Paper rocket',
}

function downloadText(filename: string, text: string, type: string) {
  const blob = new Blob([text], { type })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

export default function App() {
  const samples = useRef<Partial<Record<SampleId, HTMLCanvasElement>>>({})
  const [thumbs, setThumbs] = useState<Partial<Record<SampleId, string>>>({})
  const [logoSheet, setLogoSheet] = useState('')
  const [active, setActive] = useState<SampleId | 'upload'>('logo')
  const [source, setSource] = useState<HTMLCanvasElement | null>(null)
  const [sourceName, setSourceName] = useState(SAMPLE_LABEL.logo)
  const [detail, setDetail] = useState<Detail>('medium')
  const [paper, setPaper] = useState<PaperId>('a4')
  const [fold, setFold] = useState(1)
  const [playing, setPlaying] = useState(false)
  const [model, setModel] = useState<BuiltModel | null>(null)
  const [note, setNote] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [hot, setHot] = useState(false)
  const [exporting, setExporting] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    let cancel = false
    void (async () => {
      try {
        const mark = await wordmarkCanvas(logoAsset)
        const cloud = drawCloud()
        const rocket = drawRocket()
        if (cancel) return
        samples.current = { logo: mark, cloud, rocket }
        setThumbs({
          logo: mark.toDataURL('image/png'),
          cloud: cloud.toDataURL('image/png'),
          rocket: rocket.toDataURL('image/png'),
        })
        setLogoSheet(mark.toDataURL('image/png'))
        setSource(mark)
      } catch (err) {
        if (!cancel) setError(err instanceof Error ? err.message : 'Could not prepare the samples.')
      }
    })()
    return () => {
      cancel = true
    }
  }, [])

  useEffect(() => {
    if (!source) return
    try {
      const pixels = canvasPixels(source)
      const built = buildFromRgba(pixels.rgba, pixels.width, pixels.height, pixels.url, detail, paper)
      setModel(built)
      setFold(1)
      setPlaying(false)
      setNote(built.outline.warning ?? null)
      setError(built.pages.length ? null : 'Could not fit the pieces on a page.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not build a model from that picture.')
    }
  }, [source, detail, paper])

  useEffect(() => {
    if (!playing) return
    const start = performance.now()
    const duration = 4800
    let frame = 0
    const tick = (now: number) => {
      const u = Math.min(1, (now - start) / duration)
      const ping = u < 0.5 ? 1 - u * 2 : (u - 0.5) * 2
      setFold(ping)
      if (u < 1) frame = requestAnimationFrame(tick)
      else setPlaying(false)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [playing])

  const assets: SheetAssets | null = useMemo(() => {
    if (!model || !logoSheet) return null
    return {
      photoUrl: model.photoUrl,
      photoWidth: model.photoWidth,
      photoHeight: model.photoHeight,
      scale: model.scale,
      logoUrl: logoSheet,
      paper,
    }
  }, [model, logoSheet, paper])

  const pageSvgs = useMemo(() => {
    if (!model || !assets) return []
    return model.pages.map((page) => renderPageSvg(page, assets, model.pages.length, 'view'))
  }, [model, assets])

  const rasterSvgs = useMemo(() => {
    if (!model || !assets) return []
    return model.pages.map((page) => renderPageSvg(page, assets, model.pages.length, 'raster'))
  }, [model, assets])

  async function onFile(file: File | undefined) {
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setError('That file could not be read. Use a PNG or JPEG.')
      return
    }
    try {
      const url = URL.createObjectURL(file)
      const image = await loadImage(url)
      URL.revokeObjectURL(url)
      setSource(drawImageFit(image, 720))
      setSourceName(file.name)
      setActive('upload')
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'That file could not be read. Use a PNG or JPEG.')
    }
  }

  function chooseSample(id: SampleId) {
    const canvas = samples.current[id]
    if (!canvas) return
    setSource(canvas)
    setSourceName(SAMPLE_LABEL[id])
    setActive(id)
    setError(null)
  }

  const sheetStyle = {
    ['--sheet-w' as string]: `${PAPERS[paper].width}mm`,
    ['--sheet-h' as string]: `${PAPERS[paper].height}mm`,
  }

  return (
    <div className="page">
      <style>{`@page { size: ${paper === 'a4' ? 'A4' : 'letter'}; margin: 0; }`}</style>
      <header className="top no-print">
        <div>
          <div className="brand-lockup">
            {thumbs.logo ? <img src={thumbs.logo} alt="Automat-it" /> : null}
            <div>
              <h1>Photo paper model</h1>
              <p className="tagline">By your side at startup speed</p>
            </div>
          </div>
        </div>
        <p className="partner">
          <a href={SITE}>AWS Premier Partner</a>
          <br />
          <a href={SITE}>automat-it.com</a>
        </p>
      </header>

      <p className="lede no-print">
        Turn any photo into a low-poly paper model you can turn in 3D, unfold, and print.
      </p>
      <p className="credit no-print">
        Inspired by{' '}
        <a href={POST}>@nutlope&apos;s photo-to-paper demo</a>; this is an independent recreation, not his tool.
      </p>

      <div className="workspace">
        <aside className="panel controls no-print">
          <h2>Picture</h2>
          <div className="samples">
            {(Object.keys(SAMPLE_LABEL) as SampleId[]).map((id) => (
              <button
                key={id}
                type="button"
                className={active === id ? 'sample active' : 'sample'}
                onClick={() => chooseSample(id)}
              >
                {thumbs[id] ? <img src={thumbs[id]} alt="" /> : <span className="thumb-gap" />}
                <span>{SAMPLE_LABEL[id]}</span>
              </button>
            ))}
          </div>
          <div
            className={hot ? 'drop hot' : 'drop'}
            onDragOver={(event) => {
              event.preventDefault()
              setHot(true)
            }}
            onDragLeave={() => setHot(false)}
            onDrop={(event) => {
              event.preventDefault()
              setHot(false)
              void onFile(event.dataTransfer.files[0])
            }}
          >
            <strong>Drop a photo</strong>
            <p>PNG or JPEG, plain background works best.</p>
            <button type="button" className="file-btn" onClick={() => fileRef.current?.click()}>
              Upload
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              hidden
              onChange={(event) => {
                void onFile(event.target.files?.[0])
                event.target.value = ''
              }}
            />
          </div>

          <div className="stack">
            <h2>Detail</h2>
            <div className="segment" role="group" aria-label="Detail">
              {(Object.keys(DETAIL_PRESET) as Detail[]).map((id) => (
                <button key={id} type="button" className={detail === id ? 'on' : ''} onClick={() => setDetail(id)}>
                  {DETAIL_PRESET[id].label}
                </button>
              ))}
            </div>
            <h2>Page</h2>
            <div className="segment" role="group" aria-label="Page size">
              {(Object.keys(PAPERS) as PaperId[]).map((id) => (
                <button key={id} type="button" className={paper === id ? 'on' : ''} onClick={() => setPaper(id)}>
                  {PAPERS[id].label}
                </button>
              ))}
            </div>
          </div>

          {model ? (
            <p className="stats">
              <span>{model.pixelPoly.length} outline points</span>
              <span>{model.pixelPoly.length + 2} faces</span>
              <span>Walls 18 mm</span>
            </p>
          ) : null}

          <div className="actions">
            <button
              type="button"
              disabled={!model || !assets}
              onClick={() => {
                if (!model || !assets) return
                downloadText('automat-it-paper-model.svg', renderStackSvg(model.pages, assets), 'image/svg+xml')
              }}
            >
              Download SVG
            </button>
            <button
              type="button"
              disabled={!rasterSvgs.length || exporting}
              onClick={() => {
                setExporting(true)
                void downloadPdf(rasterSvgs, paper)
                  .catch(() => {
                    setError('The PDF could not be built in this browser. Use Print and choose Save as PDF.')
                  })
                  .finally(() => setExporting(false))
              }}
            >
              {exporting ? 'Making PDF…' : 'Download PDF'}
            </button>
            <button type="button" className="ghost" onClick={() => window.print()}>
              Print
            </button>
          </div>

          {error ? <p className="note">{error}</p> : null}
          {note ? <p className="note">{note}</p> : null}

          <h2>Assembly</h2>
          <ol className="steps">
            <li>Cut the solid lines. Keep the grey tabs.</li>
            <li>Valley-fold dash-dot lines onto the blank side.</li>
            <li>Mountain-fold dashed lines so the print faces out.</li>
            <li>Glue each numbered tab to the same number.</li>
            <li>Join the J tabs to close the wall, then cap it.</li>
          </ol>
          <p className="approx">
            Now showing {sourceName}. The shell is an extrusion of a simplified outer silhouette. Holes are not cut
            out. The slider folds one connected net; the sheets split long walls so the pieces do not overlap.
          </p>
        </aside>

        <div className="preview-card no-print">
            {model && source ? (
              <PaperPreview
                mathPoly={model.mathPoly}
                depth={model.depthPx}
                fold={fold}
                photo={source}
                sideColors={model.edgeColors}
              />
            ) : (
              <div className="preview-mount" />
            )}
            <div className="foldbar">
              <span>Flat</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={fold}
                aria-label="Fold amount"
                onChange={(event) => {
                  setPlaying(false)
                  setFold(Number(event.target.value))
                }}
              />
              <span>Folded</span>
              <button type="button" className="play" onClick={() => setPlaying(true)}>
                {playing ? 'Playing' : 'Play'}
              </button>
            </div>
            <p className="hint">Drag to turn. Scroll to zoom. Walls print at 18 mm.</p>
          </div>

          <div className="print-root sheets" style={sheetStyle}>
            {pageSvgs.map((svg, index) => (
              <div
                key={`${paper}-${detail}-${index}`}
                className="sheet"
                dangerouslySetInnerHTML={{ __html: svg }}
              />
            ))}
          </div>
      </div>

      <p className="site-foot no-print">
        Helping Startups Grow with AI, DevOps, and Data on AWS.{' '}
        <a href={SITE}>Automat-it</a>
      </p>
    </div>
  )
}

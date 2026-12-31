import { useEffect, useMemo, useRef, useState } from 'react'
import { AeoPanel } from './components/AeoPanel.tsx'
import { ConnectPanel } from './components/ConnectPanel.tsx'
import { Composer } from './components/Composer.tsx'
import { Performance } from './components/Performance.tsx'
import { PublishPanel, STEPS } from './components/PublishPanel.tsx'
import { Variations } from './components/Variations.tsx'
import { EXAMPLE_DRAFT } from './lib/example.ts'
import type { LiveResult } from './lib/live.ts'
import type { NetworkId } from './lib/networks.ts'
import { sampleResult } from './lib/sample.ts'
import { loadDraft, saveDraft } from './lib/storage.ts'
import { generateVariations, type Variation, type VariationId } from './lib/variations.ts'
import { selectWinner } from './lib/winner.ts'

const STEP_MS = 650
const ALL: VariationId[] = ['hook', 'short', 'question', 'list']

interface Run {
  network: NetworkId
  variations: Variation[]
  progress: number
}

const fingerprint = (network: NetworkId, variations: Variation[]) =>
  JSON.stringify([network, variations.map(({ id, text }) => [id, text])])

function scrollToSection(id: string) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  document.getElementById(id)?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' })
}

export default function App() {
  const [draft, setDraft] = useState(loadDraft)
  const [saved, setSaved] = useState(true)
  const [generated, setGenerated] = useState(false)
  const [selected, setSelected] = useState(() => new Set(ALL))
  const [feedView, setFeedView] = useState(false)
  const [run, setRun] = useState<Run | null>(null)
  const [live, setLive] = useState<LiveResult | null>(null)
  const shouldScroll = useRef(false)

  const { text, network } = draft

  useEffect(() => setSaved(saveDraft(draft)), [draft])

  const variations = useMemo(
    () => (generated ? generateVariations(text, network) : []),
    [generated, text, network],
  )
  const chosen = variations.filter((variation) => selected.has(variation.id))

  useEffect(() => {
    if (!shouldScroll.current || variations.length === 0) return
    shouldScroll.current = false
    scrollToSection('variations')
  }, [variations])

  useEffect(() => {
    if (!run || run.progress >= STEPS.length) return
    const timer = setTimeout(() => setRun({ ...run, progress: run.progress + 1 }), STEP_MS)
    return () => clearTimeout(timer)
  }, [run])

  const finished = run && run.progress === STEPS.length ? run : null
  const results = useMemo(
    () => finished?.variations.map((variation) => sampleResult(finished.network, variation)) ?? [],
    [finished],
  )
  const winner = useMemo(() => selectWinner(results), [results])
  const stale =
    run !== null && fingerprint(run.network, run.variations) !== fingerprint(network, chosen)

  const changeText = (next: string) => {
    setDraft((current) => ({ ...current, text: next }))
    if (!next.trim()) {
      setGenerated(false)
      setRun(null)
    }
  }

  const toggle = (id: VariationId) =>
    setSelected((current) => {
      const next = new Set(current)
      if (!next.delete(id)) next.add(id)
      return next
    })

  return (
    <>
      <header className="top">
        <h1>TREG Post Studio</h1>
        <p>
          Write one post, get four rewrites, and rehearse publishing them through an agent. Publishing is
          simulated, and nothing is ever posted.
        </p>
      </header>
      <main>
        <div className="draft">
          <Composer
            text={text}
            network={network}
            saved={saved}
            onText={changeText}
            onNetwork={(next) => setDraft((current) => ({ ...current, network: next }))}
            onExample={() => changeText(EXAMPLE_DRAFT)}
            onGenerate={() => {
              if (generated) {
                scrollToSection('variations')
              } else {
                shouldScroll.current = true
                setGenerated(true)
              }
            }}
          />
          <AeoPanel text={text} />
        </div>
        <Variations
          network={network}
          variations={variations}
          selected={selected}
          feedView={feedView}
          winner={stale ? null : (winner?.result.variation.id ?? null)}
          onToggle={toggle}
          onFeedView={setFeedView}
        />
        <PublishPanel
          network={network}
          variations={chosen}
          progress={stale ? null : (run?.progress ?? null)}
          stale={stale}
          canPublish={chosen.length > 0}
          hasVariations={variations.length > 0}
          onPublish={() => setRun({ network, variations: chosen, progress: 0 })}
        />
        <Performance
          network={finished?.network ?? null}
          results={results}
          winner={winner}
          stale={stale}
          live={live}
        />
        <ConnectPanel
          onResult={(result) => {
            setLive(result)
            if (result) scrollToSection('performance')
          }}
        />
      </main>
      <footer>
        <p>
          Inspired by <a href="https://x.com/treg_ai">Treg</a> and{' '}
          <a href="https://x.com/razamit/status/2137927793811849409">this post by @razamit</a> about
          letting an agent publish to your networks and read back how each post did.
        </p>
        <p>
          This is an unofficial demo with simulated data. It is not affiliated with Treg or any of the
          networks shown, and it never posts anything. It contacts TREG only if you enter your own key
          and ask for live numbers.
        </p>
      </footer>
    </>
  )
}

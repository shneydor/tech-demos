import { useEffect, useMemo, useRef, useState } from 'react'
import {
  DEFAULT_QUESTION_ID,
  entities,
  episodes,
  findEdge,
  questions,
  RECREATION,
} from '@/data/story.ts'
import { asOfPhrase, isNow, NOW_MS } from '@/lib/format.ts'
import { answerQuestion, projectEdges, revealedIds, timelineStops } from '@/lib/temporal.ts'
import { EpisodeFeed } from '@/components/EpisodeFeed.tsx'
import { FactDetail } from '@/components/FactDetail.tsx'
import { FactGraph } from '@/components/FactGraph.tsx'
import { QueryPanel } from '@/components/QueryPanel.tsx'
import { TimeSlider } from '@/components/TimeSlider.tsx'
import { Button } from '@/components/ui/button.tsx'

const STEP_MS = 2600
const FIRST_STEP_MS = 400
const FINALE_MS = 1800

export default function App() {
  const [revealed, setRevealed] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [asOf, setAsOf] = useState(NOW_MS)
  const [questionId, setQuestionId] = useState(DEFAULT_QUESTION_ID)
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null)
  const [selectedEpisodeId, setSelectedEpisodeId] = useState<string | null>(null)
  const finaleRef = useRef<number | null>(null)

  const stops = useMemo(() => timelineStops(NOW_MS), [])
  const revealedSet = useMemo(() => revealedIds(revealed), [revealed])
  const views = useMemo(() => projectEdges(revealedSet, asOf), [revealedSet, asOf])
  const nodes = useMemo(
    () => entities.filter((entity) => revealedSet.has(entity.introduced_by)),
    [revealedSet],
  )
  const question = questions.find((item) => item.id === questionId) ?? questions[0]
  const answer = useMemo(
    () => answerQuestion(question.edgeUuids, revealedSet, asOf),
    [question, revealedSet, asOf],
  )
  const selectedView = views.find((view) => view.edge.uuid === selectedEdgeId) ?? null
  const freshEpisodeId = playing ? (episodes[revealed - 1]?.uuid ?? null) : null

  useEffect(() => {
    if (!playing) return
    if (revealed >= episodes.length) return
    const delay = revealed === 0 ? FIRST_STEP_MS : STEP_MS
    const timeout = window.setTimeout(() => {
      const next = revealed + 1
      const episode = episodes[next - 1]
      setRevealed(next)
      setAsOf(Date.parse(episode.valid_at))
      setSelectedEpisodeId(episode.uuid)
      setSelectedEdgeId(episode.focusEdge)
      if (next === episodes.length) {
        finaleRef.current = window.setTimeout(() => {
          setAsOf(NOW_MS)
          setPlaying(false)
          finaleRef.current = null
        }, FINALE_MS)
      }
    }, delay)
    return () => window.clearTimeout(timeout)
  }, [playing, revealed])

  useEffect(() => {
    if (!selectedEdgeId) return
    if (!window.matchMedia('(max-width: 1023px)').matches) return
    document.getElementById('fact-detail')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [selectedEdgeId])

  function clearFinale() {
    if (finaleRef.current !== null) {
      window.clearTimeout(finaleRef.current)
      finaleRef.current = null
    }
  }

  function onPlay() {
    if (playing) return
    if (revealed >= episodes.length) {
      clearFinale()
      setRevealed(0)
      setSelectedEdgeId(null)
      setSelectedEpisodeId(null)
      setAsOf(NOW_MS)
    }
    setPlaying(true)
  }

  function onScrub(ms: number) {
    clearFinale()
    setPlaying(false)
    setAsOf(ms)
  }

  function onSelectEdge(uuid: string) {
    setSelectedEdgeId(uuid)
    const origin = findEdge(uuid)?.episodes[0]
    if (origin) setSelectedEpisodeId(origin)
  }

  const buttonLabel = playing
    ? 'Playing…'
    : revealed >= episodes.length
      ? 'Replay the story'
      : 'Play the story'

  return (
    <div className="mx-auto flex min-h-screen max-w-[1180px] flex-col px-4 py-6 md:px-8">
      <header className="flex flex-col gap-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-xl">
            <p className="text-xs tracking-[0.2em] text-muted-foreground uppercase">
              Temporal knowledge graph
            </p>
            <h1 className="font-serif text-4xl leading-none sm:text-5xl">Graphiti</h1>
            <p className="mt-2 text-sm leading-relaxed text-foreground/80 sm:text-base">
              Halden Goods is fictional. Press Play the story and watch a price, a role, and a
              shipping policy expire. The old facts stay in the graph and drop out of the answer.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <p className="text-sm text-muted-foreground tabular-nums">
              {revealed === 0 ? 'Not started' : `Note ${Math.min(revealed, episodes.length)} of ${episodes.length}`}
            </p>
            <Button type="button" size="lg" onClick={onPlay} disabled={playing} data-testid="play-story">
              <PlayIcon />
              {buttonLabel}
            </Button>
          </div>
        </div>
        <p className="rounded-2xl border border-border bg-card px-4 py-3 text-sm leading-relaxed" role="note">
          Recreation of Graphiti’s data model ({RECREATION.license}). This environment had no LLM
          API key, so these episodes were not passed through Graphiti. Each fact is an edge with{' '}
          <code className="text-xs">valid_at</code> and <code className="text-xs">invalid_at</code>.
          When a later note contradicts an old fact, the edge stays and gains an end date.
        </p>
      </header>

      <main className="mt-4 grid min-w-0 flex-1 gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(300px,0.85fr)]">
        <section className="flex min-w-0 flex-col gap-4">
          <FactGraph
            nodes={nodes}
            views={views}
            selectedEdgeId={selectedEdgeId}
            highlightedEpisodeId={selectedEpisodeId}
            questionEdgeIds={question.edgeUuids}
            freshEpisodeId={freshEpisodeId}
            onSelectEdge={onSelectEdge}
          />
          <FactDetail
            edge={selectedView?.edge ?? null}
            invalidAt={selectedView?.invalidAt ?? null}
            expiredAt={selectedView?.expiredAt ?? null}
            teacher={selectedView?.teacher ?? null}
            onShowEpisode={setSelectedEpisodeId}
          />
          <TimeSlider asOf={asOf} stops={stops} onChange={onScrub} />
        </section>
        <aside className="flex min-w-0 flex-col gap-4">
          <QueryPanel
            question={question}
            asOf={asOf}
            revealed={revealed}
            valid={answer.valid}
            invalid={answer.invalid}
            pending={answer.pending}
            onSelectQuestion={setQuestionId}
            onSelectEdge={onSelectEdge}
          />
          <EpisodeFeed revealed={revealed} selectedId={selectedEpisodeId} onSelect={setSelectedEpisodeId} />
        </aside>
      </main>

      <footer className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-border pt-4 text-xs text-muted-foreground">
        <a className="underline decoration-border underline-offset-2 hover:text-foreground" href={RECREATION.sourceUrl}>
          github.com/getzep/graphiti
        </a>
        <span>Apache-2.0 · Zep Software, Inc.</span>
        <a
          className="underline decoration-border underline-offset-2 hover:text-foreground"
          href="https://arxiv.org/abs/2501.13956"
        >
          Paper
        </a>
        <span className="ml-auto">{isNow(asOf) ? 'Showing what is still true' : `Showing ${asOfPhrase(asOf)}`}</span>
      </footer>
    </div>
  )
}

function PlayIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" fill="currentColor">
      <path d="M3.2 1.8a1 1 0 0 1 1.53-.85l7.1 4.2a1 1 0 0 1 0 1.7l-7.1 4.2A1 1 0 0 1 3.2 12.2Z" />
    </svg>
  )
}

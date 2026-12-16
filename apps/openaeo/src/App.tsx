import { useEffect, useMemo, useState } from 'react'
import { StageAnswers } from './components/StageAnswers.tsx'
import { StageFixes } from './components/StageFixes.tsx'
import { StageProduct } from './components/StageProduct.tsx'
import { StageQuestions } from './components/StageQuestions.tsx'
import { StageRun } from './components/StageRun.tsx'
import { StageScore } from './components/StageScore.tsx'
import { products } from './data/products.ts'
import { buildAudit, ofCount, type BuiltAudit } from './lib/audit.ts'

export const STAGES = [
  { id: 'product', step: 'Step 0', title: 'Product and buyers' },
  { id: 'questions', step: 'Step 1', title: 'Buyer questions' },
  { id: 'answers', step: 'Step 2', title: 'Example answers' },
  { id: 'score', step: 'Step 3', title: 'Score' },
  { id: 'fixes', step: 'Step 8', title: 'Ranked fixes' },
  { id: 'run', step: 'Run it', title: 'Run the skill' },
] as const

const PLAY_MS = 8000

export default function App() {
  const audits = useMemo(() => {
    const map = new Map<string, BuiltAudit>()
    for (const product of products) map.set(product.id, buildAudit(product))
    return map
  }, [])
  const [productId, setProductId] = useState(products[0].id)
  const [stageIndex, setStageIndex] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [promptId, setPromptId] = useState('p01')
  const [engine, setEngine] = useState('chatgpt')

  const audit = audits.get(productId) ?? buildAudit(products[0])
  const stage = STAGES[stageIndex]

  useEffect(() => {
    if (!playing) return
    if (stageIndex >= STAGES.length - 1) {
      setPlaying(false)
      return
    }
    const timer = window.setTimeout(() => {
      setStageIndex((current) => Math.min(STAGES.length - 1, current + 1))
    }, PLAY_MS)
    return () => window.clearTimeout(timer)
  }, [playing, stageIndex])

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [stageIndex, productId])

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const target = event.target
      if (
        target instanceof HTMLElement &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')
      ) {
        return
      }
      if (event.key === 'ArrowRight') {
        event.preventDefault()
        go(stageIndex + 1)
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault()
        go(stageIndex - 1)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [stageIndex])

  function go(next: number) {
    setPlaying(false)
    setStageIndex(Math.max(0, Math.min(STAGES.length - 1, next)))
  }

  function togglePlay() {
    if (playing) {
      setPlaying(false)
      return
    }
    if (stageIndex >= STAGES.length - 1) setStageIndex(0)
    setPlaying(true)
  }

  return (
    <div className="page">
      <header className="top">
        <div className="top-row">
          <p className="kicker">OpenAEO · one audit, on the page</p>
          <p className="links">
            <a href="https://github.com/wespreadjam/openaeo">wespreadjam/openaeo</a>
            <a href="https://x.com/spreadjam/status/2127504549909078019">Bookmark</a>
            <span>MIT</span>
          </p>
        </div>
        <h1>How an OpenAEO audit scores a product</h1>
        <p className="lede">
          Step through the skill’s own sequence for a fictional product: who it is for, the
          questions buyers ask, example answers, the mention / citation / recommendation score,
          and a ranked fix list.
        </p>
        <p className="banner">
          Fictional products. The answers were written for this demo. They are example data, not
          output from ChatGPT, Perplexity, Claude, Gemini, Copilot, or Google.
        </p>
        <div className="switcher" role="group" aria-label="Fictional product">
          {products.map((product) => {
            const built = audits.get(product.id)
            const fraction = built ? ofCount(built.scored.summary.brandRecommended) : ''
            const selected = product.id === productId
            return (
              <button
                key={product.id}
                type="button"
                className={selected ? 'product on' : 'product'}
                aria-pressed={selected}
                onClick={() => {
                  setPlaying(false)
                  setProductId(product.id)
                }}
              >
                <span className="product-name">{product.brand}</span>
                <span className="product-sells">{product.sells}</span>
                <span className="product-score">{fraction} recommended</span>
              </button>
            )
          })}
        </div>
      </header>

      <div className="body">
        <nav className="rail" aria-label="Audit stages">
          <ol>
            {STAGES.map((item, index) => (
              <li key={item.id}>
                <button
                  type="button"
                  className={index === stageIndex ? 'stage on' : 'stage'}
                  aria-current={index === stageIndex ? 'step' : undefined}
                  onClick={() => go(index)}
                >
                  <span className="stage-step">{item.step}</span>
                  <span className="stage-title">{item.title}</span>
                </button>
              </li>
            ))}
          </ol>
          <div className="transport">
            <div className="play-track" aria-hidden="true">
              <div key={`${stageIndex}-${playing}`} className={playing ? 'play-bar on' : 'play-bar'} />
            </div>
            <div className="transport-row">
              <button type="button" onClick={() => go(stageIndex - 1)} disabled={stageIndex === 0}>
                Back
              </button>
              <button
                type="button"
                onClick={() => go(stageIndex + 1)}
                disabled={stageIndex === STAGES.length - 1}
              >
                Next
              </button>
            </div>
            <button type="button" className="play" onClick={togglePlay} aria-pressed={playing}>
              {playing ? 'Pause' : 'Play walkthrough'}
            </button>
            <p className="transport-note">
              {stageIndex + 1} of {STAGES.length}
              {playing ? ' · advancing' : ''}
            </p>
          </div>
        </nav>

        <main data-stage={stage.id} data-product={audit.product.id}>
          <p className="sr-only" aria-live="polite">
            {stage.step}. {stage.title}. {audit.product.brand}. {playing ? 'Playing.' : 'Paused.'}
          </p>
          <p className="stage-kicker">
            {stage.step}
            <span>
              {audit.product.brand} · {stageIndex + 1} of {STAGES.length}
            </span>
          </p>
          <h2>{stage.title}</h2>
          {stage.id === 'product' && <StageProduct audit={audit} />}
          {stage.id === 'questions' && <StageQuestions audit={audit} />}
          {stage.id === 'answers' && (
            <StageAnswers
              audit={audit}
              promptId={promptId}
              engine={engine}
              onPrompt={(id) => {
                setPlaying(false)
                setPromptId(id)
              }}
              onEngine={(id) => {
                setPlaying(false)
                setEngine(id)
              }}
            />
          )}
          {stage.id === 'score' && <StageScore audit={audit} />}
          {stage.id === 'fixes' && <StageFixes audit={audit} />}
          {stage.id === 'run' && <StageRun />}
        </main>
      </div>
    </div>
  )
}

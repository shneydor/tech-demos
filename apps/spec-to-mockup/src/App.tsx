import { useEffect, useMemo, useState } from 'react'
import { Drift } from './components/Drift.tsx'
import { Interview } from './components/Interview.tsx'
import { MockupCanvas } from './components/MockupCanvas.tsx'
import { OneShot } from './components/OneShot.tsx'
import { Qualification } from './components/Qualification.tsx'
import { ReadOut } from './components/ReadOut.tsx'
import { Slices } from './components/Slices.tsx'
import type { MockDraft, MockScene } from './components/SupportMock.tsx'
import {
  EMPTY_ANSWERS,
  RECOMMENDED,
  interviewComplete,
  renderSpec,
  type Answers,
  type QuestionId,
} from './lib/spec.ts'
import {
  acceptSideRequest,
  allVerified,
  initialDrift,
  initialSliceStatus,
  keepPatching,
  latestEvalScore,
  markBuilding,
  markVerified,
  offerDrift,
  reopenSlice,
  throwOut,
  type SliceId,
} from './lib/workflow.ts'

const SOURCE_URL = 'https://x.com/trq212/status/2132202069406994826'
const DEFAULT_PROMPT = 'Build a support agent for Tidewell.'

type Mode = 'oneshot' | 'workflow'
type Stage = 1 | 2 | 3 | 5 | 6

const STAGES: { id: Stage; label: string }[] = [
  { id: 1, label: '1 Charter' },
  { id: 2, label: '2 Mockups' },
  { id: 3, label: '3–4 Build' },
  { id: 5, label: '5 Restart' },
  { id: 6, label: 'Read-out' },
]

export default function App() {
  const [mode, setMode] = useState<Mode>('oneshot')
  const [stage, setStage] = useState<Stage>(1)
  const [prompt, setPrompt] = useState(DEFAULT_PROMPT)
  const [generating, setGenerating] = useState(false)
  const [generated, setGenerated] = useState(false)
  const [answers, setAnswers] = useState<Answers>(EMPTY_ANSWERS)
  const [draft, setDraft] = useState<MockDraft>('v1')
  const [scene, setScene] = useState<MockScene>('active')
  const [slices, setSlices] = useState(initialSliceStatus)
  const [building, setBuilding] = useState<SliceId | null>(null)
  const [progress, setProgress] = useState(0)
  const [drift, setDrift] = useState(initialDrift)
  const [specVersion, setSpecVersion] = useState<1 | 2>(1)

  const spec = useMemo(() => renderSpec(answers, specVersion), [answers, specVersion])
  const specV2 = useMemo(
    () => renderSpec(interviewComplete(answers) ? answers : RECOMMENDED, 2),
    [answers],
  )

  useEffect(() => {
    if (!generating) return
    const timer = window.setTimeout(() => {
      setGenerating(false)
      setGenerated(true)
    }, 900)
    return () => window.clearTimeout(timer)
  }, [generating])

  useEffect(() => {
    if (!building) return
    setProgress(8)
    const tick = window.setInterval(() => {
      setProgress((value) => Math.min(92, value + 14))
    }, 120)
    const done = window.setTimeout(() => {
      setSlices((current) => markVerified(current, building))
      setBuilding(null)
      setProgress(100)
    }, 900)
    return () => {
      window.clearInterval(tick)
      window.clearTimeout(done)
    }
  }, [building])

  function resetAll() {
    setMode('oneshot')
    setStage(1)
    setPrompt(DEFAULT_PROMPT)
    setGenerating(false)
    setGenerated(false)
    setAnswers(EMPTY_ANSWERS)
    setDraft('v1')
    setScene('active')
    setSlices(initialSliceStatus())
    setBuilding(null)
    setProgress(0)
    setDrift(initialDrift())
    setSpecVersion(1)
  }

  function answer(id: QuestionId, value: string) {
    setAnswers((current) => ({ ...current, [id]: value }) as Answers)
  }

  function buildSlice(id: SliceId) {
    if (building) return
    setSlices((current) => markBuilding(current, id))
    setBuilding(id)
  }

  function iterateSlice(id: SliceId) {
    if (building) return
    setSlices((current) => reopenSlice(current, id))
  }

  return (
    <div className="page">
      <header className="hero">
        <p className="kicker">Scripted replay · ACP FDE · Thariq Shihipar</p>
        <h1>Spec to Mockup</h1>
        <p className="lede">
          A fictional Forward Deployed Engineer engagement: write a detailed charter and let the
          model interview the sponsor. Make interactive HTML mockups. Build piece by piece. If the
          branch diverges, throw it out and restart with what you learned.
        </p>
        <p className="source">
          Inspired by{' '}
          <a href={SOURCE_URL} target="_blank" rel="noreferrer">
            @trq212 on X
          </a>
          . Fictional customer: Tidewell Logistics. Day 1 use case: support-triage agent for
          dispatch teams.
        </p>
      </header>

      <p className="banner">
        Example data, not a live agent. Tidewell Logistics is fictional. Tickets, hours, evals, and
        ROI figures are scripted. No model is called.
      </p>

      <Qualification />

      <div className="mode-row">
        <div className="switch-row" role="tablist" aria-label="Build path">
          <button
            type="button"
            className={mode === 'oneshot' ? 'is-on' : ''}
            onClick={() => setMode('oneshot')}
          >
            One-shot from prompt
          </button>
          <button
            type="button"
            className={mode === 'workflow' ? 'is-on' : ''}
            onClick={() => setMode('workflow')}
          >
            Spec → Mockup workflow
          </button>
        </div>
        <button type="button" className="ghost" onClick={resetAll}>
          Reset replay
        </button>
      </div>

      {mode === 'workflow' ? (
        <nav className="stepper" aria-label="Workflow stages">
          {STAGES.map((item) => (
            <button
              key={item.id}
              type="button"
              className={stage === item.id ? 'is-on' : ''}
              onClick={() => setStage(item.id)}
            >
              {item.label}
            </button>
          ))}
        </nav>
      ) : null}

      {mode === 'oneshot' ? (
        <OneShot
          prompt={prompt}
          generating={generating}
          generated={generated}
          onPrompt={setPrompt}
          onGenerate={() => {
            if (generating || !prompt.trim()) return
            setGenerated(false)
            setGenerating(true)
          }}
        />
      ) : null}

      {mode === 'workflow' && stage === 1 ? (
        <>
          <Interview answers={answers} spec={spec} onAnswer={answer} />
          <div className="row next-row">
            <button
              type="button"
              className="primary"
              disabled={!interviewComplete(answers)}
              onClick={() => setStage(2)}
            >
              Continue to mockups
            </button>
            {!interviewComplete(answers) ? (
              <span className="hint">Answer all five questions to sign the charter.</span>
            ) : null}
          </div>
        </>
      ) : null}

      {mode === 'workflow' && stage === 2 ? (
        <>
          <MockupCanvas draft={draft} scene={scene} onDraft={setDraft} onScene={setScene} />
          <div className="row next-row">
            <button type="button" className="primary" onClick={() => setStage(3)}>
              Continue to joint build days
            </button>
          </div>
        </>
      ) : null}

      {mode === 'workflow' && stage === 3 ? (
        <>
          <Slices
            status={slices}
            progress={progress}
            active={building}
            onBuild={buildSlice}
            onIterate={iterateSlice}
          />
          <div className="row next-row">
            <button
              type="button"
              className="primary"
              disabled={!allVerified(slices)}
              onClick={() => setStage(5)}
            >
              Continue to protect the charter
            </button>
            {!allVerified(slices) ? (
              <span className="hint">Verify all four slices before the drift scenario.</span>
            ) : null}
          </div>
        </>
      ) : null}

      {mode === 'workflow' && stage === 5 ? (
        <>
          <Drift
            drift={drift}
            specV2={specV2}
            onOffer={() => setDrift((current) => offerDrift(current))}
            onAccept={() => setDrift((current) => acceptSideRequest(current))}
            onPatch={() => setDrift((current) => keepPatching(current))}
            onThrow={() => {
              setDrift((current) => throwOut(current))
              setSpecVersion(2)
              setDraft('v2')
              setScene('active')
            }}
          />
          {drift.phase === 'restarted' ? (
            <div className="row next-row">
              <button type="button" className="primary" onClick={() => setStage(6)}>
                Open executive read-out
              </button>
            </div>
          ) : null}
        </>
      ) : null}

      {mode === 'workflow' && stage === 6 ? (
        <ReadOut evalScore={latestEvalScore(slices)} roadmap={drift.roadmap} />
      ) : null}

      <aside className="why">
        <p className="kicker">Why one-shotting fails</p>
        <ul>
          <li>A short prompt leaves users, first screen, handoff, and evals unspecified, so the model invents them.</li>
          <li>Corrections after a wrong guess leave fallbacks and dead code for a path that should never have shipped.</li>
          <li>You cannot feel a flow from prose. A clickable mockup is the spec a sponsor can reject in seconds.</li>
          <li>High-entropy work needs a signed charter, then slices, then a willingness to restart.</li>
        </ul>
      </aside>
    </div>
  )
}

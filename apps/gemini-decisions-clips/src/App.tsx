import { useRef, useState } from 'react'
import { CheckPanel } from './components/CheckPanel.tsx'
import { ClipCard, type ClipState } from './components/ClipCard.tsx'
import { KeyPanel } from './components/KeyPanel.tsx'
import { Walkthrough } from './components/Walkthrough.tsx'
import { clipSrc, clips } from './lib/clips.ts'
import { DecisionRequestError, blobToBase64, createDecision } from './lib/decisions.ts'
import { clearKey, loadKey, saveKey } from './lib/key-store.ts'
import { MAX_CHECKS, PRESETS, noulQuestion, questionKey, type Check } from './lib/questions.ts'
import { meanYes, rankClips } from './lib/rank.ts'

type RunUsage = {
  input: number
  output: number
  clips: number
}

function emptyLibrary(): Record<string, ClipState> {
  return Object.fromEntries(clips.map((clip) => [clip.id, { status: 'idle', answers: {} }]))
}

function releaseLoading(prev: Record<string, ClipState>): Record<string, ClipState> {
  let changed = false
  const next = { ...prev }
  for (const clip of clips) {
    const state = next[clip.id]
    if (!state || state.status !== 'loading') continue
    changed = true
    next[clip.id] = { status: 'idle', answers: state.answers }
  }
  return changed ? next : prev
}

export default function App() {
  const stored = useState(() => loadKey())[0]
  const [apiKey, setApiKey] = useState(stored.apiKey)
  const [persist, setPersist] = useState(stored.persist)
  const [revealed, setRevealed] = useState(false)
  const [checks, setChecks] = useState<Check[]>(PRESETS)
  const [draft, setDraft] = useState('')
  const [note, setNote] = useState<string | null>(null)
  const [banner, setBanner] = useState<string | null>(null)
  const [library, setLibrary] = useState<Record<string, ClipState>>(emptyLibrary)
  const [running, setRunning] = useState(false)
  const [runUsage, setRunUsage] = useState<RunUsage | null>(null)
  const abortRef = useRef<AbortController | null>(null)
  const runId = useRef(0)

  const selected = checks.filter((check) => check.selected)
  const ranked = rankClips(clips, (clip) => meanYes(library[clip.id]?.answers, selected))
  const anyScore = ranked.some((clip) => meanYes(library[clip.id]?.answers, selected) != null)

  function onKeyChange(value: string) {
    setApiKey(value)
    saveKey(value, persist)
  }

  function onPersist(next: boolean) {
    setPersist(next)
    saveKey(apiKey, next)
  }

  function onClear() {
    setApiKey('')
    setPersist(false)
    setRevealed(false)
    clearKey()
  }

  function onToggle(id: string) {
    setChecks((prev) => {
      const target = prev.find((check) => check.id === id)
      if (!target) return prev
      if (!target.selected && prev.filter((check) => check.selected).length >= MAX_CHECKS) {
        setNote('This desk scores up to eight checks at a time.')
        return prev
      }
      setNote(null)
      return prev.map((check) => (check.id === id ? { ...check, selected: !check.selected } : check))
    })
  }

  function onRemove(id: string) {
    setChecks((prev) => prev.filter((check) => check.id !== id))
    setLibrary((prev) => {
      const next: Record<string, ClipState> = {}
      for (const [clipId, state] of Object.entries(prev)) {
        const answers = { ...state.answers }
        delete answers[id]
        next[clipId] = { ...state, answers }
      }
      return next
    })
  }

  function onAdd() {
    const phrase = draft.trim().replace(/\s+/g, ' ')
    if (phrase.length < 2) return
    const existing = checks.find((check) => check.phrase.toLowerCase() === phrase.toLowerCase())
    if (existing) {
      if (!existing.selected) onToggle(existing.id)
      setDraft('')
      return
    }
    if (checks.filter((check) => check.selected).length >= MAX_CHECKS) {
      setNote('This desk scores up to eight checks at a time.')
      return
    }
    const id = questionKey(phrase, new Set(checks.map((check) => check.id)))
    setChecks((prev) => [...prev, { id, phrase, custom: true, selected: true }])
    setDraft('')
    setNote(null)
  }

  function onStop() {
    runId.current += 1
    abortRef.current?.abort()
    setLibrary(releaseLoading)
    setRunning(false)
  }

  async function onScore() {
    const active = checks.filter((check) => check.selected)
    if (!apiKey.trim()) {
      setBanner('Paste a Gemini API key to score this library. The key stays in this browser.')
      return
    }
    if (active.length === 0) {
      setBanner('Tick or write a yes/no check, then score the library.')
      return
    }

    setBanner(null)
    setRunUsage(null)
    const id = ++runId.current
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller
    setRunning(true)
    setLibrary((prev) => {
      const next = { ...prev }
      for (const clip of clips) {
        const answers = { ...(next[clip.id]?.answers ?? {}) }
        for (const check of active) delete answers[check.id]
        next[clip.id] = { status: 'loading', answers }
      }
      return next
    })

    const questions = Object.fromEntries(active.map((check) => [check.id, noulQuestion(check.phrase)]))
    let success = 0
    let failureMessage: string | null = null
    let fatalMessage: string | null = null
    const totals: RunUsage = { input: 0, output: 0, clips: 0 }
    let cursor = 0

    async function worker() {
      while (cursor < clips.length) {
        if (controller.signal.aborted || runId.current !== id) return
        const clip = clips[cursor]
        cursor += 1
        try {
          const response = await fetch(clipSrc(clip.file), { signal: controller.signal })
          if (!response.ok) {
            throw new DecisionRequestError(`This demo could not read “${clip.title}” (${response.status}).`, false)
          }
          const imageBase64 = await blobToBase64(await response.blob())
          const result = await createDecision({
            apiKey: apiKey.trim(),
            imageBase64,
            mimeType: 'image/jpeg',
            questions,
            signal: controller.signal,
          })
          if (runId.current !== id) return
          success += 1
          if (result.usage) {
            totals.input += result.usage.total_input_tokens
            totals.output += result.usage.total_output_tokens
            totals.clips += 1
            setRunUsage({ ...totals })
          }
          setLibrary((prev) => ({
            ...prev,
            [clip.id]: {
              status: 'done',
              answers: { ...prev[clip.id].answers, ...result.answers },
            },
          }))
        } catch (error) {
          if (runId.current !== id) return
          if (error instanceof DOMException && error.name === 'AbortError') {
            setLibrary((prev) => {
              const current = prev[clip.id]
              if (!current || current.status !== 'loading') return prev
              return { ...prev, [clip.id]: { status: 'idle', answers: current.answers } }
            })
            return
          }
          const message = error instanceof Error ? error.message : 'Scoring failed.'
          failureMessage = message
          setLibrary((prev) => ({
            ...prev,
            [clip.id]: {
              status: 'error',
              answers: prev[clip.id]?.answers ?? {},
              error: message,
            },
          }))
          if (error instanceof DecisionRequestError && error.fatal) {
            fatalMessage = message
            setBanner(message)
            controller.abort()
          }
        }
      }
    }

    await Promise.all(Array.from({ length: Math.min(3, clips.length) }, () => worker()))
    if (runId.current !== id) return
    const message = fatalMessage
    setLibrary((prev) => {
      const released = releaseLoading(prev)
      if (!message) return released
      const next = { ...released }
      for (const clip of clips) {
        const state = next[clip.id]
        if (state?.status === 'done') continue
        next[clip.id] = {
          status: 'error',
          answers: state?.answers ?? {},
          error: message,
        }
      }
      return next
    })
    setRunning(false)
    if (message) setBanner(message)
    else if (success === 0 && failureMessage) setBanner(failureMessage)
  }

  return (
    <div className="page">
      <div className="sprocket" aria-hidden="true" />
      <header className="mast">
        <p className="kicker">Gemini Decision 1 · beta</p>
        <h1>Decisions clip tagger</h1>
        <p className="lede">
          Ten openly licensed stills stand in for a media archive. Tick yes/no checks, and Gemini
          Decision 1 returns a calibrated P(yes) for each one. The grid sorts by the average.
        </p>
        <p className="mast-links">
          <a href="https://x.com/timourxyz/status/2130049568788427189" target="_blank" rel="noreferrer">
            Source note by @timourxyz
          </a>
          <a href="https://aistudio.google.com/docs/decisions-api" target="_blank" rel="noreferrer">
            Decisions API docs
          </a>
        </p>
      </header>

      <div className="deck">
        <KeyPanel
          apiKey={apiKey}
          persist={persist}
          revealed={revealed}
          onChange={onKeyChange}
          onPersist={onPersist}
          onClear={onClear}
          onToggleReveal={() => setRevealed((value) => !value)}
        />
        <CheckPanel
          checks={checks}
          draft={draft}
          note={note}
          running={running}
          onToggle={onToggle}
          onRemove={onRemove}
          onDraft={setDraft}
          onAdd={onAdd}
          onScore={() => {
            void onScore()
          }}
          onStop={onStop}
        />
      </div>

      {banner ? (
        <p className="banner" role="alert">
          {banner}
        </p>
      ) : null}

      <section className="library" aria-labelledby="library-heading">
        <div className="library-head">
          <div>
            <h2 id="library-heading">Library</h2>
            <p>{anyScore ? 'Highest mean P(yes) first.' : 'Library order until a score comes back.'}</p>
          </div>
          <p className="count" aria-live="polite">
            {running ? 'Scoring the library…' : '10 stills'}
            {runUsage
              ? ` · this run ${runUsage.input} input tokens, ${runUsage.output} output tokens across ${runUsage.clips} stills`
              : ''}
          </p>
        </div>
        {anyScore ? null : <Walkthrough />}
        <div className="grid">
          {ranked.map((clip) => (
            <ClipCard
              key={clip.id}
              clip={clip}
              state={library[clip.id] ?? { status: 'idle', answers: {} }}
              checks={selected}
              score={meanYes(library[clip.id]?.answers, selected)}
            />
          ))}
        </div>
      </section>

      <section className="colophon">
        <div>
          <h2>What this page will and will not do</h2>
          <ul>
            <li>Live mode is the only mode. No replay file ships with this demo, because no API key was available to precompute real answers.</li>
            <li>Each still goes out as an inline JPEG at resolution low, one request per still, model gemini-decision-1.</li>
            <li>P(yes) is the noul field. Confidence is the separate confidence field. The match score is the average of the P(yes) values for the checks that are on.</li>
            <li>
              Browser calls POST to https://generativelanguage.googleapis.com/<wbr />v1beta/<wbr />decisions.
              A preflight from https://shneydor.github.io is allowed for that POST. If your browser still cannot read the response, scoring stops and the bars stay empty.
            </li>
            <li>Google bills input tokens on the key you paste. Clear removes the key from session storage and local storage.</li>
          </ul>
        </div>
        <div>
          <h2>Sources and licenses</h2>
          <p className="panel-copy">
            These are resized copies of Wikimedia Commons files. The file page is the source of each license. Share-alike terms stay with the copies.
          </p>
          <ul className="sources">
            {clips.map((clip) => (
              <li key={clip.id}>
                <a href={clip.sourceUrl} target="_blank" rel="noreferrer">
                  {clip.title}
                </a>
                <span>
                  {' '}
                  · {clip.author} · {clip.license}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  )
}

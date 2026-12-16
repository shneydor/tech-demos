import { useEffect, useRef, useState } from 'react'
import { Detail } from './components/Detail.tsx'
import { Rail } from './components/Rail.tsx'
import { THREADS } from './data/workday.ts'
import type { Bucket } from './data/workday.ts'
import { BEATS, inboxAtBeat } from './lib/autoplay.ts'
import {
  advanceAgent,
  handOff,
  idsIn,
  initialInbox,
  moveSelection,
  moveTo,
  pressOne,
  select,
  setDraft,
  startAgent,
  threadById,
  type Filter,
  type Inbox,
} from './lib/inbox.ts'

type Play = 'idle' | 'playing' | 'paused' | 'finished'

type Overlay = {
  filter: Filter
  handoffOpen: boolean
  moveOpen: boolean
  editing: boolean
  composer: string
  mobilePane: 'list' | 'detail'
}

const MANUAL: Overlay = {
  filter: 'open',
  handoffOpen: false,
  moveOpen: false,
  editing: false,
  composer: '',
  mobilePane: 'list',
}

function overlayFromBeat(index: number): Overlay {
  const beat = BEATS[Math.max(0, Math.min(index, BEATS.length - 1))]
  return {
    filter: beat.filter,
    handoffOpen: beat.handoffOpen,
    moveOpen: false,
    editing: false,
    composer: beat.composer,
    mobilePane: 'detail',
  }
}

function keepSelection(inbox: Inbox, id: string, filter: Filter, before: Bucket): Inbox {
  if (filter === 'open' || inbox.byId[id].bucket === before) return inbox
  if (idsIn(inbox, filter).includes(inbox.selectedId)) return inbox
  const fallback = idsIn(inbox, filter)[0]
  return fallback ? select(inbox, fallback) : inbox
}

export default function App() {
  const [inbox, setInbox] = useState<Inbox>(() => initialInbox())
  const [play, setPlay] = useState<Play>('idle')
  const [beatIndex, setBeatIndex] = useState(0)
  const [overlay, setOverlay] = useState<Overlay>(MANUAL)
  const [runId, setRunId] = useState(0)
  const baseline = useRef('')
  const playRef = useRef(play)
  playRef.current = play

  useEffect(() => {
    if (play !== 'playing') return
    if (beatIndex >= BEATS.length - 1) {
      setPlay('finished')
      return
    }
    const wait = BEATS[beatIndex]?.holdMs ?? 1000
    const timer = window.setTimeout(() => setBeatIndex(beatIndex + 1), wait)
    return () => window.clearTimeout(timer)
  }, [play, beatIndex, runId])

  useEffect(() => {
    if (playRef.current !== 'playing') return
    setInbox(inboxAtBeat(beatIndex))
    setOverlay(overlayFromBeat(beatIndex))
  }, [beatIndex, runId])

  const runningId = THREADS.find((thread) => {
    const agent = inbox.byId[thread.id]?.agent
    return !!agent && !agent.finished && agent.intent !== 'unknown'
  })?.id

  useEffect(() => {
    if (play === 'playing' || play === 'paused' || !runningId) return
    const timer = window.setTimeout(() => {
      setInbox((current) => advanceAgent(current, runningId))
    }, 800)
    return () => window.clearTimeout(timer)
  }, [play, runningId, inbox.byId[runningId ?? '']?.agent?.shownSteps])

  function pauseForManual() {
    if (playRef.current === 'playing') setPlay('paused')
  }

  function playFromStart() {
    setRunId((current) => current + 1)
    setBeatIndex(0)
    setPlay('playing')
    setInbox(inboxAtBeat(0))
    setOverlay(overlayFromBeat(0))
  }

  function resetDesk() {
    setPlay('idle')
    setBeatIndex(0)
    setInbox(initialInbox())
    setOverlay(MANUAL)
  }

  function onFilter(filter: Filter) {
    pauseForManual()
    setOverlay((current) => ({
      ...current,
      filter,
      mobilePane: 'list',
      handoffOpen: false,
      editing: false,
      moveOpen: false,
    }))
    setInbox((current) => {
      const ids = idsIn(current, filter)
      if (!ids.includes(current.selectedId) && ids[0]) return select(current, ids[0])
      return current
    })
  }

  function onSelect(id: string) {
    pauseForManual()
    setInbox((current) => select(current, id))
    setOverlay((current) => ({
      ...current,
      mobilePane: 'detail',
      editing: false,
      handoffOpen: false,
      moveOpen: false,
    }))
  }

  function onPressOne() {
    pauseForManual()
    setOverlay((current) => ({
      ...current,
      editing: false,
      handoffOpen: false,
      moveOpen: false,
      mobilePane: 'detail',
    }))
    setInbox((current) => {
      const id = current.selectedId
      const before = current.byId[id].bucket
      return keepSelection(pressOne(current, id), id, overlay.filter, before)
    })
  }

  function onBeginEdit() {
    pauseForManual()
    const currentThread = threadById(inbox.selectedId)
    const run = inbox.byId[inbox.selectedId]
    if (!run || run.bucket === 'done' || currentThread.draftStyle === 'note') return
    baseline.current = run.draft
    setOverlay((current) => ({
      ...current,
      editing: true,
      handoffOpen: false,
      moveOpen: false,
      mobilePane: 'detail',
    }))
  }

  function onDraft(text: string) {
    setInbox((current) => setDraft(current, current.selectedId, text))
  }

  function onSaveEdit() {
    setOverlay((current) => ({ ...current, editing: false }))
  }

  function onCancelEdit() {
    setInbox((current) => setDraft(current, current.selectedId, baseline.current))
    setOverlay((current) => ({ ...current, editing: false }))
  }

  function onHandoffOpen() {
    pauseForManual()
    const thread = threadById(inbox.selectedId)
    if (!thread.handoff || inbox.byId[inbox.selectedId].bucket === 'done') return
    setOverlay((current) => ({
      ...current,
      handoffOpen: true,
      editing: false,
      moveOpen: false,
      mobilePane: 'detail',
    }))
  }

  function onHandoffClose() {
    setOverlay((current) => ({ ...current, handoffOpen: false }))
  }

  function onHandoffConfirm() {
    pauseForManual()
    setInbox((current) => handOff(current, current.selectedId))
    setOverlay((current) => ({ ...current, handoffOpen: false }))
  }

  function onToggleMove() {
    pauseForManual()
    setOverlay((current) => ({ ...current, moveOpen: !current.moveOpen, handoffOpen: false }))
  }

  function onMove(bucket: Bucket) {
    pauseForManual()
    setOverlay((current) => ({ ...current, moveOpen: false }))
    setInbox((current) => {
      const id = current.selectedId
      const before = current.byId[id].bucket
      return keepSelection(moveTo(current, id, bucket), id, overlay.filter, before)
    })
  }

  function onComposer(text: string) {
    setOverlay((current) => ({ ...current, composer: text }))
  }

  function onInstruct(text: string) {
    pauseForManual()
    setInbox((current) => startAgent(current, current.selectedId, text))
    setOverlay((current) => ({ ...current, composer: '', mobilePane: 'detail' }))
  }

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey) return
      const target = event.target as HTMLElement | null
      const typing =
        !!target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      const key = event.key

      if (key === 'Escape') {
        event.preventDefault()
        pauseForManual()
        setOverlay((current) => ({
          ...current,
          editing: false,
          handoffOpen: false,
          moveOpen: false,
        }))
        if (overlay.editing) {
          setInbox((current) => setDraft(current, current.selectedId, baseline.current))
        }
        return
      }

      if (typing) return

      if (overlay.handoffOpen) {
        if (key === 'Enter') {
          event.preventDefault()
          onHandoffConfirm()
        }
        return
      }

      if (key === 'j' || key === 'J' || key === 'ArrowDown') {
        event.preventDefault()
        pauseForManual()
        setInbox((current) => moveSelection(current, overlay.filter, 1))
        setOverlay((current) => ({
          ...current,
          mobilePane: 'detail',
          editing: false,
          handoffOpen: false,
          moveOpen: false,
        }))
        return
      }

      if (key === 'k' || key === 'K' || key === 'ArrowUp') {
        event.preventDefault()
        pauseForManual()
        setInbox((current) => moveSelection(current, overlay.filter, -1))
        setOverlay((current) => ({
          ...current,
          mobilePane: 'detail',
          editing: false,
          handoffOpen: false,
          moveOpen: false,
        }))
        return
      }

      if (key === '1') {
        event.preventDefault()
        onPressOne()
        return
      }

      if (key === '2') {
        event.preventDefault()
        onBeginEdit()
        return
      }

      if (key === 'h' || key === 'H') {
        event.preventDefault()
        onHandoffOpen()
      }
    }

    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const thread = threadById(inbox.selectedId)
  const run = inbox.byId[inbox.selectedId]
  const caption =
    play === 'idle'
      ? 'Manual play. 1 sends or approves, 2 edits, J and K move, H hands a thread off.'
      : BEATS[Math.min(beatIndex, BEATS.length - 1)].caption

  const playLabel =
    play === 'playing' ? 'Pause' : play === 'paused' ? 'Resume' : play === 'finished' ? 'Play again' : 'Play demo'

  return (
    <div className={`app ${overlay.mobilePane === 'detail' ? 'show-detail' : 'show-list'}`}>
      <header className="top">
        <div className="brand">
          <svg className="logo" viewBox="0 0 32 32" aria-hidden="true">
            <rect x="3" y="5" width="26" height="20" rx="3" fill="none" stroke="currentColor" strokeWidth="1.7" />
            <path d="M3 11h26" stroke="currentColor" strokeWidth="1.7" />
            <path d="M8 16h16M8 20h10" stroke="#e4c27a" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
          <div>
            <p className="brand-name">One Inbox</p>
            <p className="brand-sub">Ashmere Cloud · Thursday desk</p>
          </div>
        </div>
        <p className="persona">
          <strong>Rowan Hale</strong>
          <span>Principal, solutions architecture</span>
        </p>
        <div className="controls">
          <button type="button" className="btn quiet" onClick={resetDesk}>
            Reset desk
          </button>
          <button
            type="button"
            className="btn light"
            onClick={() => {
              if (play === 'playing') setPlay('paused')
              else if (play === 'paused') setPlay('playing')
              else playFromStart()
            }}
          >
            {playLabel}
          </button>
          <button type="button" className="btn light" onClick={playFromStart}>
            Restart
          </button>
        </div>
      </header>

      <p className="banner">
        Scripted replay. No model. No connected accounts. Every person, company, and number on this
        page is fictional.
      </p>
      {inbox.receipt && inbox.receipt.threadId !== inbox.selectedId ? (
        <p className="toast" role="status">
          {inbox.receipt.keyLabel ? <kbd>{inbox.receipt.keyLabel}</kbd> : null}
          <span>
            <strong>{inbox.receipt.title}.</strong> {inbox.receipt.text}
          </span>
        </p>
      ) : null}

      <div className="stage">
        <Rail inbox={inbox} filter={overlay.filter} onFilter={onFilter} onSelect={onSelect} />
        <Detail
          inbox={inbox}
          thread={thread}
          run={run}
          handoffOpen={overlay.handoffOpen}
          moveOpen={overlay.moveOpen}
          editing={overlay.editing}
          composer={overlay.composer}
          onBack={() => setOverlay((current) => ({ ...current, mobilePane: 'list' }))}
          onPressOne={onPressOne}
          onBeginEdit={onBeginEdit}
          onDraft={onDraft}
          onSaveEdit={onSaveEdit}
          onCancelEdit={onCancelEdit}
          onHandoffOpen={onHandoffOpen}
          onHandoffClose={onHandoffClose}
          onHandoffConfirm={onHandoffConfirm}
          onToggleMove={onToggleMove}
          onMove={onMove}
          onComposer={onComposer}
          onInstruct={onInstruct}
        />
      </div>

      <footer className="caption-bar">
        <p className="caption" role="status">
          {caption}
        </p>
        <p className="keys">
          <kbd>1</kbd> send
          <kbd>2</kbd> edit
          <kbd>J</kbd>
          <kbd>K</kbd> move
          <kbd>H</kbd> hand off
        </p>
      </footer>
    </div>
  )
}

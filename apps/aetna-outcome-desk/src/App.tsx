import { useEffect, useState } from 'react'
import { ChatPane, type ChatMessage } from './components/ChatPane.tsx'
import { DeskPane, type DeskPhase } from './components/DeskPane.tsx'
import { Meter } from './components/Meter.tsx'
import {
  CHAT_TURN_MINUTES,
  CHAT_TURNS,
  closingLine,
  DESK_STEPS,
  deskStream,
  HANDOFF_MINUTES,
  JUDGMENT_MINUTES,
  PREFILLED_OUTCOME,
  replyForTurn,
  SOURCE_LABEL,
  SOURCE_URL,
  type Choice,
  type Decision,
} from './lib/replay.ts'

type ChatState = {
  draft: string
  messages: ChatMessage[]
  prompts: number
  attentionMinutes: number
  workMinutes: number
  nextTurn: number
  writing: boolean
  seq: number
}

type DeskState = {
  outcome: string
  phase: DeskPhase
  stepIndex: number
  decisions: Decision[]
  workMinutes: number
  attentionMinutes: number
  changeOpen: boolean
  changeDraft: string
  changeError: boolean
}

function initialChat(): ChatState {
  return {
    draft: '',
    messages: [],
    prompts: 0,
    attentionMinutes: 0,
    workMinutes: 0,
    nextTurn: 0,
    writing: false,
    seq: 0,
  }
}

function initialDesk(): DeskState {
  return {
    outcome: PREFILLED_OUTCOME,
    phase: 'editing',
    stepIndex: 0,
    decisions: [],
    workMinutes: 0,
    attentionMinutes: 0,
    changeOpen: false,
    changeDraft: '',
    changeError: false,
  }
}

function advanceDesk(state: DeskState, decisions: Decision[], attentionMinutes: number): DeskState {
  const nextIndex = state.stepIndex + 1
  const next = DESK_STEPS[nextIndex]
  const base = {
    ...state,
    decisions,
    attentionMinutes,
    changeOpen: false,
    changeError: false,
  }
  if (!next) {
    return { ...base, phase: 'done', stepIndex: nextIndex }
  }
  if (next.type === 'judgment') {
    return { ...base, phase: 'judgment', stepIndex: nextIndex, changeDraft: next.changeSeed }
  }
  return { ...base, phase: 'working', stepIndex: nextIndex, changeDraft: '' }
}

export default function App() {
  const [chat, setChat] = useState<ChatState>(initialChat)
  const [desk, setDesk] = useState<DeskState>(initialDesk)

  useEffect(() => {
    if (!chat.writing) return
    const turn = chat.nextTurn
    const timer = window.setTimeout(() => {
      const reply = replyForTurn(turn)
      setChat((current) => {
        if (!current.writing || current.nextTurn !== turn) return current
        return {
          ...current,
          writing: false,
          nextTurn: turn + 1,
          workMinutes: current.workMinutes + reply.workMinutes,
          seq: current.seq + 1,
          messages: [
            ...current.messages,
            {
              id: current.seq + 1,
              role: 'assistant',
              text: reply.text,
              workMinutes: reply.workMinutes,
            },
          ],
        }
      })
    }, 1400)
    return () => window.clearTimeout(timer)
  }, [chat.writing, chat.nextTurn])

  useEffect(() => {
    if (desk.phase !== 'working') return
    const step = DESK_STEPS[desk.stepIndex]
    if (!step || step.type !== 'work') return
    const index = desk.stepIndex
    const timer = window.setTimeout(() => {
      setDesk((current) => {
        const active = DESK_STEPS[current.stepIndex]
        if (current.phase !== 'working' || current.stepIndex !== index || !active || active.type !== 'work') {
          return current
        }
        return advanceDesk(
          { ...current, workMinutes: current.workMinutes + active.workMinutes },
          current.decisions,
          current.attentionMinutes,
        )
      })
    }, step.delayMs)
    return () => window.clearTimeout(timer)
  }, [desk.phase, desk.stepIndex])

  function sendChat() {
    const text = chat.draft.trim()
    if (!text || chat.writing) return
    setChat((current) => {
      if (current.writing || current.draft.trim().length === 0) return current
      return {
        ...current,
        draft: '',
        writing: true,
        prompts: current.prompts + 1,
        attentionMinutes: current.attentionMinutes + CHAT_TURN_MINUTES,
        seq: current.seq + 1,
        messages: [...current.messages, { id: current.seq + 1, role: 'user', text }],
      }
    })
  }

  function handoff() {
    const outcome = desk.outcome.trim()
    if (desk.phase !== 'editing' || outcome.length === 0) return
    const first = DESK_STEPS[0]
    setDesk((current) => {
      if (current.phase !== 'editing' || current.outcome.trim().length === 0) return current
      return {
        ...current,
        outcome: current.outcome.trim(),
        phase: 'working',
        stepIndex: 0,
        attentionMinutes: HANDOFF_MINUTES,
        changeDraft: first?.type === 'judgment' ? first.changeSeed : '',
      }
    })
  }

  function choose(choice: Choice, note = '') {
    setDesk((current) => {
      if (current.phase !== 'judgment') return current
      const step = DESK_STEPS[current.stepIndex]
      if (!step || step.type !== 'judgment') return current
      const decisions = [...current.decisions, { id: step.id, choice, note }]
      const attention = current.attentionMinutes + JUDGMENT_MINUTES[choice]
      return advanceDesk(current, decisions, attention)
    })
  }

  function confirmChange() {
    const note = desk.changeDraft.trim()
    if (note.length === 0) {
      setDesk((current) => ({ ...current, changeError: true }))
      return
    }
    choose('change', note)
  }

  const suggestion = CHAT_TURNS[chat.nextTurn]?.suggestion ?? null
  const stream = desk.phase === 'editing' ? [] : deskStream(desk.stepIndex, desk.outcome, desk.decisions)

  return (
    <div className="page">
      <header className="hero">
        <div>
          <p className="kicker">Scripted replay · Automat-it</p>
          <h1>Aetna outcome desk</h1>
          <p className="lede">
            Same clinical-study request, two ways of working. Prompt for each piece of the proposal, or hand off
            one outcome and step in only to judge.
          </p>
        </div>
        <blockquote>
          <p>
            “In five years we’ll kind of look back a little bit and laugh at the idea of prompts. It’s very
            skeuomorphic.”
          </p>
          <footer>
            Charles Lamanna, EVP of Copilot, to Superhuman AI. Reported by{' '}
            <a href={SOURCE_URL}>{SOURCE_LABEL}</a>.
          </footer>
        </blockquote>
      </header>
      <p className="banner">
        Scripted replay. No model is called. Minutes and hours are illustrative, not measured productivity.
      </p>
      <ul className="legend">
        <li>
          <span className="badge badge-session">From the session</span>
          <span>Recorded in the Automat-it session with Aetna Health.</span>
        </li>
        <li>
          <span className="badge badge-example">Example data</span>
          <span>Architecture, volumes, timelines, and proposal wording written for this replay.</span>
        </li>
      </ul>
      <div className="meter-wrap">
        <Meter
          chatPrompts={chat.prompts}
          chatMinutes={chat.attentionMinutes}
          chatWorkMinutes={chat.workMinutes}
          deskJudgments={desk.decisions.length}
          deskMinutes={desk.attentionMinutes}
          deskWorkMinutes={desk.workMinutes}
        />
      </div>
      <main className="stage">
        <ChatPane
          draft={chat.draft}
          messages={chat.messages}
          prompts={chat.prompts}
          attentionMinutes={chat.attentionMinutes}
          writing={chat.writing}
          suggestion={suggestion}
          onDraft={(value) => setChat((current) => ({ ...current, draft: value }))}
          onSend={sendChat}
          onUseSuggestion={() => {
            if (!suggestion || chat.writing) return
            setChat((current) => ({ ...current, draft: suggestion }))
          }}
          onReset={() => setChat(initialChat())}
        />
        <DeskPane
          outcome={desk.outcome}
          phase={desk.phase}
          stepIndex={desk.stepIndex}
          stream={stream}
          attentionMinutes={desk.attentionMinutes}
          judgmentCount={desk.decisions.length}
          changeOpen={desk.changeOpen}
          changeDraft={desk.changeDraft}
          changeError={desk.changeError}
          closing={closingLine(desk.decisions)}
          onOutcome={(value) => setDesk((current) => (current.phase === 'editing' ? { ...current, outcome: value } : current))}
          onHandoff={handoff}
          onChoose={(choice) => choose(choice)}
          onOpenChange={() => setDesk((current) => ({ ...current, changeOpen: true, changeError: false }))}
          onChangeDraft={(value) => setDesk((current) => ({ ...current, changeDraft: value, changeError: false }))}
          onConfirmChange={confirmChange}
          onCancelChange={() => setDesk((current) => ({ ...current, changeOpen: false, changeError: false }))}
          onReset={() => setDesk(initialDesk())}
        />
      </main>
      <footer className="colophon">
        <p>
          Aetna Health, New York, the Chief Marketing MD, the 2 to 5 hours at $500 an hour, and the office-hours
          pushback are from an Automat-it working session. The session stopped before who does the work today, cost
          per unit, and studies per year. Lines marked Example data — the flow, the first slice, and the proposal
          wording — were written for this replay. The yardstick is Lamanna’s description of where he wants AI to
          go, not a result this page measured. Interview write-up: <a href={SOURCE_URL}>{SOURCE_LABEL}</a>.
        </p>
      </footer>
    </div>
  )
}

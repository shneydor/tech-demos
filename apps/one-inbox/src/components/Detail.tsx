import { useEffect, useRef } from 'react'
import type { AgentStep, Bucket, LearningDay, Thread } from '../data/workday.ts'
import {
  BUCKET_LABEL,
  learnedWhy,
  primaryLabel,
  wasEdited,
  type Inbox,
  type Runtime,
} from '../lib/inbox.ts'
import { Badge } from './Badge.tsx'

function RichText({ text, marks = [] }: { text: string; marks?: string[] }) {
  if (marks.length === 0) return <>{text}</>
  const pattern = new RegExp(`(${marks.map(escapeRegExp).join('|')})`, 'g')
  const parts = text.split(pattern)
  return (
    <>
      {parts.map((part, index) =>
        marks.includes(part) ? <mark key={index}>{part}</mark> : <span key={index}>{part}</span>,
      )}
    </>
  )
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function Days({ days }: { days: LearningDay[] }) {
  return (
    <section className="days" aria-label="How this draft changed">
      <header>
        <h3>It learns from what you send</h3>
        <p>A fixed example on this memo. Day 1 was rewritten, day 3 lost a few words, day 5 went out as drafted.</p>
      </header>
      <ol>
        {days.map((day) => (
          <li key={day.day} className={day.day === 'Day 5' ? 'day final' : 'day'}>
            <span className="day-label">{day.day}</span>
            <span className="day-note">{day.note}</span>
            <p>
              <RichText text={day.text} marks={day.marks} />
            </p>
          </li>
        ))}
      </ol>
    </section>
  )
}

function Steps({
  steps,
  shown,
  finished,
}: {
  steps: AgentStep[]
  shown: number
  finished: boolean
}) {
  return (
    <ol className="steps">
      {steps.map((step, index) => {
        const done = finished || index < shown
        const doing = !finished && index === shown
        const state = done ? 'done' : doing ? 'doing' : 'wait'
        return (
          <li key={step.doing} className={state}>
            <span className="dot" aria-hidden="true" />
            <span>{done ? step.done : step.doing}</span>
          </li>
        )
      })}
    </ol>
  )
}

export function Detail({
  inbox,
  thread,
  run,
  handoffOpen,
  moveOpen,
  editing,
  composer,
  onBack,
  onPressOne,
  onBeginEdit,
  onDraft,
  onSaveEdit,
  onCancelEdit,
  onHandoffOpen,
  onHandoffClose,
  onHandoffConfirm,
  onToggleMove,
  onMove,
  onComposer,
  onInstruct,
}: {
  inbox: Inbox
  thread: Thread
  run: Runtime
  handoffOpen: boolean
  moveOpen: boolean
  editing: boolean
  composer: string
  onBack: () => void
  onPressOne: () => void
  onBeginEdit: () => void
  onDraft: (text: string) => void
  onSaveEdit: () => void
  onCancelEdit: () => void
  onHandoffOpen: () => void
  onHandoffClose: () => void
  onHandoffConfirm: () => void
  onToggleMove: () => void
  onMove: (bucket: Bucket) => void
  onComposer: (text: string) => void
  onInstruct: (text: string) => void
}) {
  const scroller = useRef<HTMLDivElement>(null)
  const editor = useRef<HTMLTextAreaElement>(null)
  const logRef = useRef<HTMLDivElement>(null)
  const confirmRef = useRef<HTMLButtonElement>(null)
  const sheetRef = useRef<HTMLElement>(null)
  const label = primaryLabel(thread, run)
  const why = run.bucket === 'hidden' ? (thread.hiddenWhy ?? learnedWhy(inbox, thread.id)) : null
  const edited = wasEdited(thread, run)
  const canEdit =
    run.bucket !== 'done' &&
    thread.draftStyle !== 'note' &&
    !(thread.agent && run.agent && !run.agent.finished)

  useEffect(() => {
    scroller.current?.scrollTo({ top: 0 })
  }, [thread.id])

  useEffect(() => {
    if (editing) editor.current?.focus()
  }, [editing, thread.id])

  useEffect(() => {
    if (!run.agent) return
    logRef.current?.scrollIntoView({ block: 'nearest' })
  }, [thread.id, run.agent])

  useEffect(() => {
    if (!handoffOpen) return
    sheetRef.current?.scrollIntoView({ block: 'nearest' })
    confirmRef.current?.focus()
  }, [handoffOpen])

  const stampTitle =
    thread.draftStyle === 'slide'
      ? 'Approved with the 1 key'
      : thread.draftStyle === 'note'
        ? 'Noted with the 1 key'
        : 'Sent with the 1 key'

  return (
    <article className="detail" aria-live="polite">
      <button type="button" className="back" onClick={onBack}>
        All threads
      </button>
      <div className="detail-scroll" ref={scroller}>
        <header className="detail-head">
          <div className="row-top">
            <Badge source={thread.source} />
            <span className="via">{thread.via}</span>
            <span className="when">{thread.when}</span>
          </div>
          <h2>{thread.title}</h2>
          <p className="who-line">
            <strong>{thread.from}</strong>
            <span>{thread.role}</span>
          </p>
        </header>

        {why ? (
          <p className="why-callout">
            <span>Hidden, and why</span>
            {why}
          </p>
        ) : null}

        {run.handedTo ? (
          <div className="stamp">
            <kbd>H</kbd>
            <div>
              <strong>Handed to {run.handedTo}</strong>
              <span>The draft and the full thread are attached. Nothing left this browser.</span>
            </div>
          </div>
        ) : null}

        {run.sentText && !run.handedTo && !thread.agent ? (
          <div className="stamp">
            <kbd>1</kbd>
            <div>
              <strong>{stampTitle}</strong>
              <span>Marked done. Nothing left this browser.</span>
            </div>
          </div>
        ) : null}

        {thread.days ? <Days days={thread.days} /> : null}

        <section className="original">
          <h3>Thread</h3>
          {thread.earlier?.map((line) => (
            <blockquote key={line.when}>
              <footer>
                {line.from} · {line.when}
              </footer>
              <p>{line.text}</p>
            </blockquote>
          ))}
          <blockquote>
            <footer>
              {thread.from} · {thread.when}
            </footer>
            <p>{thread.body}</p>
          </blockquote>
        </section>

        {run.sentText && !thread.agent ? (
          <section className="draft sent">
            <h3>{run.handedTo ? 'Draft that went with it' : 'What you approved'}</h3>
            <p>{run.sentText}</p>
          </section>
        ) : (
          <section className={editing ? 'draft editing' : 'draft'}>
            <h3>
              {thread.draftLabel}
              {edited ? <em> You changed this draft</em> : null}
            </h3>
            {thread.slide && !editing ? (
              <div className="slide">
                <p className="slide-kicker">{thread.slide.kicker}</p>
                <p className="slide-title">{thread.slide.title}</p>
                <div className="slide-options">
                  {thread.slide.options.map((option) => (
                    <div key={option.name}>
                      <span>{option.time}</span>
                      <strong>{option.name}</strong>
                      <p>{option.line}</p>
                    </div>
                  ))}
                </div>
                <p className="slide-foot">{thread.slide.footer}</p>
              </div>
            ) : null}
            {thread.fixPoints && !editing ? (
              <ul className="fix-points">
                {thread.fixPoints.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            ) : null}
            {editing ? (
              <textarea
                ref={editor}
                value={run.draft}
                aria-label="Edit the draft"
                onChange={(event) => onDraft(event.target.value)}
              />
            ) : thread.slide || thread.fixPoints ? null : (
              <p>{run.draft}</p>
            )}
            {thread.slide && !editing ? <p className="draft-caption">{run.draft}</p> : null}
          </section>
        )}

        {thread.agent ? (
          <section className="talk" ref={logRef}>
            <h3>Talk to {thread.agent.name}</h3>
            {run.agent ? (
              <>
                <p className="said">
                  You said <strong>{run.agent.instruction}</strong>
                </p>
                {run.agent.intent === 'unknown' ? (
                  <p className="fallback">{run.agent.result}</p>
                ) : (
                  <Steps
                    steps={run.agent.intent === 'hold' ? thread.agent.hold.steps : thread.agent.merge.steps}
                    shown={run.agent.shownSteps}
                    finished={run.agent.finished}
                  />
                )}
                {run.agent.finished && run.agent.intent !== 'unknown' ? (
                  <p className="result">{run.agent.result}</p>
                ) : null}
              </>
            ) : (
              <p className="said">Nothing runs until you say so, in plain words.</p>
            )}
            {!run.agent || run.agent.intent === 'unknown' ? (
              <form
                className="composer"
                onSubmit={(event) => {
                  event.preventDefault()
                  const text = composer.trim()
                  if (text) onInstruct(text)
                }}
              >
                <label htmlFor="composer">What should {thread.agent.name} do?</label>
                <div className="composer-row">
                  <input
                    id="composer"
                    value={composer}
                    placeholder="Merge it"
                    onChange={(event) => onComposer(event.target.value)}
                  />
                  <button type="submit">Tell {thread.agent.name}</button>
                </div>
                <div className="chips">
                  {thread.agent.suggestions.map((suggestion) => (
                    <button key={suggestion} type="button" onClick={() => onInstruct(suggestion)}>
                      {suggestion}
                    </button>
                  ))}
                </div>
              </form>
            ) : null}
          </section>
        ) : null}

        {handoffOpen && thread.handoff ? (
          <section className="sheet" role="dialog" aria-labelledby="handoff-title" ref={sheetRef}>
            <h3 id="handoff-title">Hand this to {thread.handoff.name}</h3>
            <p>
              {thread.handoff.role}. {thread.handoff.why}
            </p>
            <div className="attached">
              <h4>Draft</h4>
              <p>{run.draft}</p>
              <h4>Full thread</h4>
              <p>
                <strong>{thread.from}.</strong> {thread.body}
              </p>
            </div>
            <div className="sheet-actions">
              <button ref={confirmRef} type="button" className="btn primary" onClick={onHandoffConfirm}>
                Hand it over
              </button>
              <button type="button" className="btn" onClick={onHandoffClose}>
                Cancel
              </button>
            </div>
          </section>
        ) : null}
      </div>

      <footer className="actions">
        {editing ? (
          <>
            <button type="button" className="btn primary" onClick={onSaveEdit}>
              Keep this draft
            </button>
            <button type="button" className="btn" onClick={onCancelEdit}>
              Cancel
            </button>
            <span className="hint">Keeping it does not send it.</span>
          </>
        ) : (
          <>
            {label ? (
              <button type="button" className="btn primary" onClick={onPressOne}>
                <kbd>1</kbd>
                {label}
              </button>
            ) : null}
            {canEdit ? (
              <button type="button" className="btn" onClick={onBeginEdit}>
                <kbd>2</kbd>
                Edit
              </button>
            ) : null}
            {thread.handoff && run.bucket !== 'done' ? (
              <button type="button" className="btn" onClick={onHandoffOpen}>
                <kbd>H</kbd>
                Hand to {thread.handoff.name.split(' ')[0]}
              </button>
            ) : null}
            {run.bucket !== 'done' ? (
              <div className="move-wrap">
                <button
                  type="button"
                  className="btn"
                  aria-expanded={moveOpen}
                  onClick={onToggleMove}
                >
                  Move
                </button>
                {moveOpen ? (
                  <div className="move-menu" role="menu">
                    {(['needs', 'worth', 'later', 'hidden'] as const).map((bucket) => (
                      <button
                        key={bucket}
                        type="button"
                        role="menuitem"
                        disabled={run.bucket === bucket}
                        onClick={() => onMove(bucket)}
                      >
                        {bucket === 'hidden' ? 'Hidden' : BUCKET_LABEL[bucket]}
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
            ) : (
              <span className="hint">Done on this page. Nothing was sent.</span>
            )}
          </>
        )}
      </footer>
    </article>
  )
}

import { useEffect, useRef } from 'react'
import {
  badgeLabel,
  choiceLabel,
  DESK_STEPS,
  formatHours,
  formatMinutes,
  HANDOFF_MINUTES,
  JUDGMENT_MINUTES,
  workHours,
  type Choice,
  type Decision,
  type DeskStep,
  type StreamItem,
} from '../lib/replay.ts'

export type DeskPhase = 'editing' | 'working' | 'judgment' | 'done'

type DeskPaneProps = {
  outcome: string
  phase: DeskPhase
  stepIndex: number
  stream: StreamItem[]
  attentionMinutes: number
  judgmentCount: number
  changeOpen: boolean
  changeDraft: string
  changeError: boolean
  closing: string
  onOutcome: (value: string) => void
  onHandoff: () => void
  onChoose: (choice: Choice) => void
  onOpenChange: () => void
  onChangeDraft: (value: string) => void
  onConfirmChange: () => void
  onCancelChange: () => void
  onReset: () => void
}

function stepState(index: number, stepIndex: number, phase: DeskPhase): 'done' | 'now' | 'wait' {
  if (phase === 'done' || index < stepIndex) return 'done'
  if (phase !== 'editing' && index === stepIndex) return 'now'
  return 'wait'
}

function DecisionMark({ ask, decision }: { ask: string; decision: Decision }) {
  return (
    <article className={`mark mark-${decision.choice}`}>
      <p className="card-kicker">Judgment · {choiceLabel(decision.choice)}</p>
      <h3>{ask}</h3>
      <p className="fine">
        {formatMinutes(JUDGMENT_MINUTES[decision.choice])} of attention
        {decision.choice === 'change' && decision.note ? ` · “${decision.note}”` : ''}
      </p>
    </article>
  )
}

export function DeskPane({
  outcome,
  phase,
  stepIndex,
  stream,
  attentionMinutes,
  judgmentCount,
  changeOpen,
  changeDraft,
  changeError,
  closing,
  onOutcome,
  onHandoff,
  onChoose,
  onOpenChange,
  onChangeDraft,
  onConfirmChange,
  onCancelChange,
  onReset,
}: DeskPaneProps) {
  const current: DeskStep | undefined = DESK_STEPS[stepIndex]
  const judgment = phase === 'judgment' && current?.type === 'judgment' ? current : null
  const judgmentRef = useRef<HTMLElement>(null)
  const doneRef = useRef<HTMLParagraphElement>(null)

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const behavior = reduce ? 'auto' : 'smooth'
    if (phase === 'judgment') {
      judgmentRef.current?.scrollIntoView({ behavior, block: 'start' })
    }
    if (phase === 'done') {
      doneRef.current?.scrollIntoView({ behavior, block: 'end' })
    }
  }, [phase, stepIndex])

  return (
    <section className="pane pane-desk" aria-labelledby="desk-title" data-phase={phase}>
      <header className="pane-head">
        <div>
          <p className="pane-kicker">Right · outcome desk</p>
          <h2 id="desk-title">One outcome, then judgment</h2>
          <p className="pane-note">Step in only to judge. Attention runs for the handoff and each judgment.</p>
        </div>
        <button type="button" className="text-btn" onClick={onReset}>
          Reset
        </button>
      </header>
      <dl className="stats">
        <div>
          <dt>Judgments</dt>
          <dd>{judgmentCount}</dd>
        </div>
        <div>
          <dt>Attention</dt>
          <dd>{formatMinutes(attentionMinutes)}</dd>
        </div>
      </dl>
      {phase === 'editing' ? null : (
      <ol className="stepper" aria-label="Desk steps">
        {DESK_STEPS.map((step, index) => {
          const state = stepState(index, stepIndex, phase)
          return (
            <li key={step.label} className={`step step-${state}`}>
              {step.label}
            </li>
          )
        })}
      </ol>
      )}
      <div className="pane-body">
        {phase === 'editing' ? (
          <form
            className="handoff"
            onSubmit={(event) => {
              event.preventDefault()
              onHandoff()
            }}
          >
            <label htmlFor="outcome">Outcome</label>
            <textarea
              id="outcome"
              rows={2}
              value={outcome}
              onChange={(event) => onOutcome(event.target.value)}
            />
            <button type="submit" className="send" disabled={outcome.trim().length === 0}>
              Hand off · {formatMinutes(HANDOFF_MINUTES)}
            </button>
            {outcome.trim().length === 0 ? <p className="fine">Write the outcome first.</p> : null}
          </form>
        ) : (
          <div className="stream" aria-live="polite">
            <p className="outcome-lock">Outcome · {outcome}</p>
            {stream.map((item, index) =>
              item.kind === 'artifact' ? (
                <article
                  key={`${item.artifact.id}-${index}`}
                  className={item.artifact.id === 'packet' ? 'artifact artifact-packet' : 'artifact'}
                >
                  <div className="card-flags">
                    <p className={`badge badge-${item.artifact.badge}`}>{badgeLabel(item.artifact.badge)}</p>
                    <p className="card-kicker">{item.artifact.kicker}</p>
                  </div>
                  <h3>{item.artifact.title}</h3>
                  {item.artifact.blocks.map((block, blockIndex) => {
                    if (block.type === 'p') return <p key={blockIndex}>{block.text}</p>
                    const List = block.type === 'ol' ? 'ol' : 'ul'
                    return (
                      <List key={blockIndex}>
                        {block.items.map((line) => (
                          <li key={line}>{line}</li>
                        ))}
                      </List>
                    )
                  })}
                  <p className="fine">Illustrative work · {formatHours(workHours(item.artifact.workMinutes))}</p>
                </article>
              ) : (
                <DecisionMark key={`${item.decision.id}-${index}`} ask={item.ask} decision={item.decision} />
              ),
            )}
            {phase === 'working' && current?.type === 'work' ? (
              <p className="working">
                <span className="pulse" aria-hidden="true" />
                {current.status}
                <span className="working-aside">Your attention is not running.</span>
              </p>
            ) : null}
            {judgment ? (
              <article className="judgment" aria-labelledby="judgment-ask" ref={judgmentRef}>
                <p className="card-kicker">Needs your judgment</p>
                <h3 id="judgment-ask">{judgment.ask}</h3>
                <p>{judgment.why}</p>
                <p className="fine">
                  Approve or reject costs {formatMinutes(JUDGMENT_MINUTES.approve)}. A rewrite costs{' '}
                  {formatMinutes(JUDGMENT_MINUTES.change)}. The stream stays paused until you choose.
                </p>
                {changeOpen ? (
                  <form
                    className="change-form"
                    onSubmit={(event) => {
                      event.preventDefault()
                      onConfirmChange()
                    }}
                  >
                    <label htmlFor="change-line">What should change?</label>
                    <textarea
                      id="change-line"
                      rows={3}
                      value={changeDraft}
                      onChange={(event) => onChangeDraft(event.target.value)}
                    />
                    {changeError ? (
                      <p className="form-alert" role="alert">
                        Write the line, or go back.
                      </p>
                    ) : null}
                    <div className="judge-actions">
                      <button type="submit" className="judge-primary">
                        Use this line
                      </button>
                      <button type="button" onClick={onCancelChange}>
                        Back
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="judge-actions">
                    <button type="button" className="judge-primary" onClick={() => onChoose('approve')}>
                      Approve
                    </button>
                    <button type="button" onClick={onOpenChange}>
                      Change
                    </button>
                    <button type="button" onClick={() => onChoose('reject')}>
                      Reject
                    </button>
                  </div>
                )}
              </article>
            ) : null}
            {phase === 'done' ? (
              <p className="done" ref={doneRef}>
                {closing}
              </p>
            ) : null}
          </div>
        )}
      </div>
    </section>
  )
}

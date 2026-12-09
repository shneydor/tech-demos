import { clipSrc, type Clip } from '../lib/clips.ts'
import type { NoulAnswer } from '../lib/decisions.ts'
import type { Check } from '../lib/questions.ts'
import { formatProb } from '../lib/rank.ts'

export type ClipState = {
  status: 'idle' | 'loading' | 'done' | 'error'
  answers: Record<string, NoulAnswer>
  error?: string
}

type ClipCardProps = {
  clip: Clip
  state: ClipState
  checks: Check[]
  score: number | null
}

export function ClipCard({ clip, state, checks, score }: ClipCardProps) {
  return (
    <article className="card" aria-busy={state.status === 'loading'}>
      <div className="frame">
        <img src={clipSrc(clip.file)} alt={clip.alt} />
        {score != null ? (
          <p className="match">
            <span>Mean P(yes)</span>
            <strong>{formatProb(score)}</strong>
          </p>
        ) : null}
      </div>
      <div className="card-body">
        <h3>{clip.title}</h3>
        <p className="credit">
          <a href={clip.sourceUrl} target="_blank" rel="noreferrer">
            {clip.license}
          </a>
          <span aria-hidden="true"> · </span>
          <span>{clip.author}</span>
        </p>
        {state.status === 'loading' ? <p className="status">Sending this still…</p> : null}
        {state.status === 'error' && state.error ? <p className="status status-error">{state.error}</p> : null}
        {checks.length > 0 ? (
          <ul className="meters">
            {checks.map((check) => {
              const answer = state.answers[check.id]
              if (!answer) {
                return (
                  <li key={check.id} className="pending">
                    <span>{check.phrase}</span>
                    <span>Waiting for a score</span>
                  </li>
                )
              }
              const width = Math.min(1, Math.max(0, answer.noul)) * 100
              return (
                <li key={check.id}>
                  <div className="meter-label">
                    <span>{check.phrase}</span>
                    <span className="meter-value">{formatProb(answer.noul)}</span>
                  </div>
                  <div
                    className="meter-track"
                    role="meter"
                    aria-valuemin={0}
                    aria-valuemax={1}
                    aria-valuenow={answer.noul}
                    aria-label={`${check.phrase} P(yes) ${formatProb(answer.noul)}, confidence ${formatProb(answer.confidence)}`}
                  >
                    <div className="meter-fill" style={{ width: `${width}%` }} />
                  </div>
                  <p className="confidence">confidence {formatProb(answer.confidence)}</p>
                </li>
              )
            })}
          </ul>
        ) : (
          <p className="pending-empty">Tick a check to ask about this still.</p>
        )}
      </div>
    </article>
  )
}

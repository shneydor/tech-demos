import { engineLabel, type BuiltAudit } from '../lib/audit.ts'
import type { ScoredAnswer } from '../lib/score.ts'

const ENGINES = ['chatgpt', 'perplexity']

export function StageAnswers({
  audit,
  promptId,
  engine,
  onPrompt,
  onEngine,
}: {
  audit: BuiltAudit
  promptId: string
  engine: string
  onPrompt: (id: string) => void
  onEngine: (engine: string) => void
}) {
  const prompts = audit.scored.prompts
  const selectedId = prompts.some((row) => row.id === promptId) ? promptId : prompts[0]?.id
  const answer = audit.scored.answers.find((row) => row.id === selectedId && row.engine === engine)
  const prompt = prompts.find((row) => row.id === selectedId)

  return (
    <div className="stack">
      <p className="prose">
        Step 2 stores one file per answer at <code>aeo/answers/&lt;engine&gt;/&lt;id&gt;.md</code>.
        The skill asks Claude from a clean folder and gives you a paste pack for the other
        engines. One run per prompt. A full audit also collects three samples on the prompts
        closest to a purchase. This page has one sample, on two engines, and the text is example
        data.
      </p>
      <div className="chips" role="group" aria-label="Prompt">
        {prompts.map((row) => (
          <button
            key={row.id}
            type="button"
            className={row.id === selectedId ? 'chip on' : 'chip'}
            aria-pressed={row.id === selectedId}
            onClick={() => onPrompt(row.id)}
          >
            <span>{row.id}</span>
            <small>{row.type === 'branded' ? 'not scored' : row.type}</small>
          </button>
        ))}
      </div>
      <div className="chips" role="group" aria-label="Example engine">
        {ENGINES.map((id) => (
          <button
            key={id}
            type="button"
            className={id === engine ? 'chip on' : 'chip'}
            aria-pressed={id === engine}
            onClick={() => onEngine(id)}
          >
            Example {engineLabel(id)}
          </button>
        ))}
      </div>
      {answer && prompt ? <AnswerCard answer={answer} /> : null}
    </div>
  )
}

function AnswerCard({ answer }: { answer: ScoredAnswer }) {
  const branded = answer.type === 'branded'
  const status = branded
    ? answer.wrongClaim
      ? 'Branded. Out of the score. Wrong claim for the accuracy check.'
      : 'Branded. Out of the score. Used only for the accuracy check.'
    : answer.loss
      ? answer.loss
      : 'recommended'

  return (
    <article className="answer">
      <p className="example-flag">Example data · not real engine output</p>
      <header>
        <p className="answer-engine">
          Example {engineLabel(answer.engine)} · {answer.id}
        </p>
        <h3>{answer.prompt}</h3>
        <p className="answer-tags">
          <span>{answer.type || 'untagged'}</span>
          {answer.words ? <span>{answer.words} words</span> : null}
          <span className={`pill loss-${status.replace(/[, ]+/g, '-')}`}>{status}</span>
        </p>
      </header>
      <pre className="answer-text">{answer.text}</pre>
      <dl className="score-row">
        <div>
          <dt>Named, first mention</dt>
          <dd>{answer.namedInOrder.join(', ') || 'No tracked brand'}</dd>
        </div>
        <div>
          <dt>Recommended, hand-filled</dt>
          <dd>{answer.recommended.length ? answer.recommended.join(', ') : 'None'}</dd>
        </div>
        <div>
          <dt>Own site cited</dt>
          <dd>
            {answer.ownSiteCited ? 'Yes' : 'No'}
            {answer.ownSourcePosition ? ` · source ${answer.ownSourcePosition}` : ''}
          </dd>
        </div>
        <div>
          <dt>How it answered</dt>
          <dd>{answer.searched ? 'Has citations, so treated as searched' : 'No citations, so treated as memory'}</dd>
        </div>
        <div>
          <dt>Position if recommended</dt>
          <dd>{answer.recommendedPosition ?? 'Not recommended'}</dd>
        </div>
        <div>
          <dt>Script label</dt>
          <dd>{answer.scriptLabel.replace('_', ' ')}</dd>
        </div>
      </dl>
      {answer.mentionsSkipped.length > 0 ? (
        <p className="note">
          Skipped as another product: “{answer.mentionsSkipped[0]}”
        </p>
      ) : null}
    </article>
  )
}

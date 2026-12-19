import { EXAMPLE_LABEL } from '../data/engagement.ts'
import { SupportMock } from './SupportMock.tsx'

const FAILURES = [
  {
    title: 'Wrong first screen',
    body: 'The prompt said “support agent”, so the model opened on a vanity analytics wall. The ticket queue is a leftover tab.',
  },
  {
    title: 'Invented billing copilot',
    body: 'A billing copilot appeared and offered to post invoice credits. Billing automation was never the Day 1 use case.',
  },
  {
    title: 'No evals',
    body: 'The board shows deflection and CSAT chrome. There is no kickoff eval set and no pass threshold.',
  },
  {
    title: 'No human handoff',
    body: 'Low-confidence and tool-down tickets still get an auto-reply. The escalate state is missing.',
  },
]

type Props = {
  prompt: string
  generating: boolean
  generated: boolean
  onPrompt: (value: string) => void
  onGenerate: () => void
}

export function OneShot({ prompt, generating, generated, onPrompt, onGenerate }: Props) {
  return (
    <section className="panel oneshot">
      <div className="panel-head">
        <p className="kicker">One-shot from prompt</p>
        <h2>A short prompt, then a finished-looking board</h2>
        <p>
          This is the path Thariq says he usually regrets. The model can emit a support dashboard. It
          still guesses the Day 1 product.
        </p>
      </div>
      <label className="prompt-field">
        Prompt
        <textarea value={prompt} onChange={(event) => onPrompt(event.target.value)} rows={3} />
      </label>
      <div className="row">
        <button
          type="button"
          className="primary"
          onClick={onGenerate}
          disabled={generating || !prompt.trim()}
        >
          {generating ? 'Generating the whole app…' : generated ? 'Generate again' : 'Generate in one shot'}
        </button>
        <span className="hint">Scripted replay. No model is called.</span>
      </div>
      {generating ? (
        <div className="beat" role="status">
          <div className="bar">
            <i />
          </div>
          Writing analytics, a billing copilot, and a support board with no evals and no handoff.
        </div>
      ) : null}
      {generated && !generating ? (
        <>
          <div className="fail-grid">
            {FAILURES.map((item) => (
              <article key={item.title}>
                <h3>{item.title}</h3>
                <p>{item.body}</p>
              </article>
            ))}
          </div>
          <div className="arch">
            <p className="kicker">Architecture after one shot</p>
            <pre>{`src/App.tsx                 1980 lines
src/legacy/AnalyticsBoard.tsx  kept "for compatibility"
src/billing/Copilot.tsx        invented, not in the charter
evals/                         missing
handoff/                       missing`}</pre>
          </div>
          <p className="mock-example">{EXAMPLE_LABEL}</p>
          <div className="canvas-frame">
            <SupportMock draft="v1" scene="active" />
          </div>
        </>
      ) : null}
    </section>
  )
}

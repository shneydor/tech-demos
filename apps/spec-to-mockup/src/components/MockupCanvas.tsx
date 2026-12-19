import { SupportMock, type MockDraft, type MockScene } from './SupportMock.tsx'

type Props = {
  draft: MockDraft
  scene: MockScene
  onDraft: (draft: MockDraft) => void
  onScene: (scene: MockScene) => void
}

const SCENES: [MockScene, string][] = [
  ['empty', 'Empty'],
  ['active', 'Active'],
  ['handoff', 'Low-confidence Human Handoff'],
  ['tool', 'Tool/Data Unavailable'],
]

export function MockupCanvas({ draft, scene, onDraft, onScene }: Props) {
  return (
    <section className="panel">
      <div className="panel-head">
        <p className="kicker">Stage 2 · Clickable HTML mockup review</p>
        <h2>Sponsors and customer engineers click the flow before any slice is built</h2>
        <p>
          Draft v1 follows the thin prompt: analytics first, billing copilot, no evals, no handoff.
          Draft v2 is queue-first with explicit Approve and Escalate. Switch drafts, then click all
          four states.
        </p>
      </div>
      <div className="switch-row" role="tablist" aria-label="Mockup draft">
        <button type="button" className={draft === 'v1' ? 'is-on' : ''} onClick={() => onDraft('v1')}>
          Draft v1 · cluttered
        </button>
        <button type="button" className={draft === 'v2' ? 'is-on' : ''} onClick={() => onDraft('v2')}>
          Draft v2 · refined
        </button>
      </div>
      <div className="switch-row" role="tablist" aria-label="Mockup state">
        {SCENES.map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={scene === id ? 'is-on' : ''}
            onClick={() => onScene(id)}
          >
            {label}
          </button>
        ))}
      </div>
      <p className="hint">
        {draft === 'v1'
          ? 'v1: first tab is Analytics. Empty is undesigned. Handoff and tool-down still auto-reply.'
          : 'v2: queue first. Empty is a quiet board. Low confidence forces Escalate. Tool-down holds the ticket.'}
      </p>
      <div className="canvas-frame" key={`${draft}-${scene}`}>
        <SupportMock draft={draft} scene={scene} />
      </div>
    </section>
  )
}

import { TriageMock, type MockDraft, type MockScene } from './TriageMock.tsx'

type Props = {
  draft: MockDraft
  scene: MockScene
  onDraft: (draft: MockDraft) => void
  onScene: (scene: MockScene) => void
}

export function MockupCanvas({ draft, scene, onDraft, onScene }: Props) {
  return (
    <section className="panel">
      <div className="panel-head">
        <p className="kicker">Stage 2 · Interactive HTML mockups</p>
        <h2>Click the flow before any slice is built</h2>
        <p>
          Draft v1 follows the thin prompt: analytics first, invented chrome, missing states. Draft
          v2 is the refined queue. Switch drafts, then click Empty, Active, and Radio-down. Buttons
          inside the mockup change that mockup.
        </p>
      </div>
      <div className="switch-row" role="tablist" aria-label="Mockup draft">
        <button
          type="button"
          className={draft === 'v1' ? 'is-on' : ''}
          onClick={() => onDraft('v1')}
        >
          Draft v1 · cluttered
        </button>
        <button
          type="button"
          className={draft === 'v2' ? 'is-on' : ''}
          onClick={() => onDraft('v2')}
        >
          Draft v2 · refined
        </button>
      </div>
      <div className="switch-row" role="tablist" aria-label="Mockup state">
        {(
          [
            ['empty', 'Empty'],
            ['active', 'Active'],
            ['edge', 'Radio-down'],
          ] as const
        ).map(([id, label]) => (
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
          ? 'v1: first tab is Analytics. Empty is undesigned. Radio-down is a 500. Acknowledge does nothing.'
          : 'v2: queue first. Empty is a quiet board. Radio-down freezes assign and shows the paper path. Acknowledge works for the lead.'}
      </p>
      <div className="canvas-frame" key={`${draft}-${scene}`}>
        <TriageMock draft={draft} scene={scene} />
      </div>
    </section>
  )
}

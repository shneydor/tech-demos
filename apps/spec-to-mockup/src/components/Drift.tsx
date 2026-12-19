import { driftLabel, type DriftState } from '../lib/workflow.ts'

type Props = {
  drift: DriftState
  specV2: string
  onOffer: () => void
  onAccept: () => void
  onPatch: () => void
  onThrow: () => void
}

export function Drift({ drift, specV2, onOffer, onAccept, onPatch, onThrow }: Props) {
  return (
    <section className="panel">
      <div className="panel-head">
        <p className="kicker">Stage 5 · Protect the Charter</p>
        <h2>When the branch leaves the charter, throw it out</h2>
        <p>
          Mid-sprint scope creep lands: add billing automation and keep the old dashboard. Patching
          leaves fallbacks. Restarting carries the lessons into a v2 charter and parks billing on
          the Production Roadmap.
        </p>
      </div>
      <div className="drift-meter">
        <div>
          <p className="kicker">Drift detector</p>
          <strong>{drift.score}</strong>
          <span>{driftLabel(drift.score)}</span>
        </div>
        <div className="bar drift-bar">
          <i style={{ width: `${drift.score}%` }} />
        </div>
      </div>
      {drift.phase === 'idle' ? (
        <button type="button" className="primary" onClick={onOffer}>
          Play the scope-creep request
        </button>
      ) : null}
      {drift.phase === 'offered' ? (
        <div className="side-request">
          <p>
            “Also add billing automation, and keep the old dashboard so we don’t break anyone who
            already saw the one-shot.”
          </p>
          <div className="row">
            <button type="button" className="danger" onClick={onAccept}>
              Accept and keep building
            </button>
            <button type="button" onClick={onThrow}>
              Refuse and keep the refined mockup
            </button>
          </div>
        </div>
      ) : null}
      {drift.phase === 'tangled' || drift.phase === 'patched' ? (
        <div className="tangle">
          <p className="kicker">Tangled branch · example files</p>
          <pre>{`src/App.tsx                      dual queues
src/legacy/AnalyticsBoard.tsx    restored "for compatibility"
src/billing/Copilot.tsx          billing automation mid-sprint
src/flags.ts                     BILLING_FALLBACK=true, USE_OLD_QUEUE=true
mockup v2                        no longer matches the running UI
patches kept                     ${drift.patches}`}</pre>
          <div className="row">
            <button type="button" onClick={onPatch}>
              Keep patching
            </button>
            <button type="button" className="primary" onClick={onThrow}>
              Throw out and restart cleanly
            </button>
          </div>
        </div>
      ) : null}
      {drift.phase === 'restarted' ? (
        <div className="restart">
          <p className="kicker">Clean restart · v2 charter</p>
          <p>The tangled branch is gone. These constraints move into the v2 charter:</p>
          <ul>
            {drift.carried.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <p className="kicker">Production Roadmap</p>
          <ul>
            {drift.roadmap.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <pre>{specV2}</pre>
        </div>
      ) : null}
    </section>
  )
}

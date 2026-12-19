import {
  SLICES,
  type SliceId,
  type SliceStatus,
  verifiedCount,
} from '../lib/workflow.ts'

type Props = {
  status: Record<SliceId, SliceStatus>
  progress: number
  active: SliceId | null
  onBuild: (id: SliceId) => void
  onIterate: (id: SliceId) => void
}

export function Slices({ status, progress, active, onBuild, onIterate }: Props) {
  return (
    <section className="panel">
      <div className="panel-head">
        <p className="kicker">Stages 3–4 · Piece-by-piece slices</p>
        <h2>Give the agent the spec and the mockup, then ship one vertical cut</h2>
        <p>
          Each slice is a playable path, not a layer cake. Build it, read the checks, then iterate
          if the mockup moved. Later slices stay locked until the previous one is verified.
        </p>
      </div>
      <p className="progress-line">
        {verifiedCount(status)} of {SLICES.length} slices verified
      </p>
      <ol className="slices">
        {SLICES.map((slice, index) => {
          const state = status[slice.id]
          const building = state === 'building'
          return (
            <li key={slice.id} className={`slice slice-${state}`}>
              <div className="slice-top">
                <span className="slice-index">{index + 1}</span>
                <div>
                  <h3>{slice.title}</h3>
                  <p>{slice.outcome}</p>
                </div>
                <span className={`badge badge-${state}`}>
                  {state === 'verified' ? 'Verified' : state === 'building' ? 'Building' : state === 'ready' ? 'Ready' : 'Locked'}
                </span>
              </div>
              {state === 'locked' ? (
                <p className="hint">Verify the previous slice first.</p>
              ) : null}
              {building ? (
                <div className="beat" role="status">
                  <div className="bar">
                    <i style={{ width: `${progress}%` }} />
                  </div>
                  Building {slice.files.join(', ')}
                </div>
              ) : null}
              {state === 'verified' || building ? (
                <div className="diff">
                  <p className="kicker">Diff / checks</p>
                  <ul>
                    {slice.files.map((file) => (
                      <li key={file}>
                        <code>{file}</code>
                      </li>
                    ))}
                  </ul>
                  <ul className="checks">
                    {slice.checks.map((check) => (
                      <li key={check.id} className={state === 'verified' && check.pass ? 'pass' : ''}>
                        {state === 'verified' && check.pass ? 'Pass' : 'Wait'} · {check.label}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
              <div className="row">
                <button
                  type="button"
                  className="primary"
                  disabled={state !== 'ready' || active !== null}
                  onClick={() => onBuild(slice.id)}
                >
                  Build this slice
                </button>
                <button
                  type="button"
                  disabled={state !== 'verified' || active !== null}
                  onClick={() => onIterate(slice.id)}
                >
                  Iterate after a mockup tweak
                </button>
              </div>
            </li>
          )
        })}
      </ol>
    </section>
  )
}

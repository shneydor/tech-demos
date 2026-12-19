import { useMemo, useState } from 'react'
import {
  EMPTY_COPY,
  EXAMPLE_LABEL,
  INCIDENTS,
  RADIO_DOWN_COPY,
  type Incident,
} from '../data/incidents.ts'

export type MockDraft = 'v1' | 'v2'
export type MockScene = 'empty' | 'active' | 'edge'

type Props = {
  draft: MockDraft
  scene: MockScene
}

export function TriageMock({ draft, scene }: Props) {
  const incidents = scene === 'empty' ? [] : INCIDENTS
  const [selectedId, setSelectedId] = useState<string | null>(
    scene === 'empty' ? null : scene === 'edge' ? 'NL-429' : 'NL-441',
  )
  const [acked, setAcked] = useState<string[]>([])
  const [note, setNote] = useState('')

  const selected = useMemo(
    () => incidents.find((item) => item.id === selectedId) ?? null,
    [incidents, selectedId],
  )

  if (draft === 'v1') {
    return (
      <V1Board
        scene={scene}
        incidents={incidents}
        selected={selected}
        onSelect={setSelectedId}
      />
    )
  }

  return (
    <V2Board
      scene={scene}
      incidents={incidents}
      selected={selected}
      acked={acked}
      note={note}
      onSelect={setSelectedId}
      onAck={(id) => setAcked((current) => (current.includes(id) ? current : [...current, id]))}
      onNote={setNote}
    />
  )
}

function V1Board({
  scene,
  incidents,
  selected,
  onSelect,
}: {
  scene: MockScene
  incidents: Incident[]
  selected: Incident | null
  onSelect: (id: string) => void
}) {
  return (
    <div className="mock mock-v1">
      <header className="mock-v1-top">
        <strong>Northline Ops Cloud</strong>
        <nav>
          <span className="is-on">Analytics</span>
          <span>Queue</span>
          <span>Map</span>
          <span>Billing</span>
          <span>Chat</span>
          <span>Copilot</span>
        </nav>
      </header>
      <p className="mock-example">{EXAMPLE_LABEL}</p>
      <div className="mock-v1-kpis">
        <article>
          <span>Shift score</span>
          <b>86</b>
        </article>
        <article>
          <span>MTTR</span>
          <b>41m</b>
        </article>
        <article>
          <span>Crews</span>
          <b>4</b>
        </article>
        <article>
          <span>AI confidence</span>
          <b>0.91</b>
        </article>
      </div>
      <div className="mock-v1-grid">
        <section>
          <h3>Today at a glance</h3>
          <div className="fake-chart" aria-hidden="true">
            <i style={{ height: '40%' }} />
            <i style={{ height: '70%' }} />
            <i style={{ height: '55%' }} />
            <i style={{ height: '88%' }} />
            <i style={{ height: '33%' }} />
            <i style={{ height: '62%' }} />
          </div>
          <p className="mock-v1-copilot">
            Copilot: I drafted a customer email and a billing adjustment. Want me to send both?
          </p>
        </section>
        <section>
          <h3>Incidents (hidden under analytics)</h3>
          {incidents.length === 0 ? (
            <p className="mock-v1-missing">No rows. Empty state not designed.</p>
          ) : (
            <ul>
              {incidents.map((item) => (
                <li key={item.id}>
                  <button type="button" onClick={() => onSelect(item.id)}>
                    {item.id} {item.title} · {item.severity}
                  </button>
                </li>
              ))}
            </ul>
          )}
          {selected ? (
            <p className="mock-v1-detail">
              {selected.summary}{' '}
              <button type="button" disabled>
                Acknowledge
              </button>
            </p>
          ) : null}
          {scene === 'edge' ? (
            <p className="mock-v1-error">Error 500. Something went wrong. Retry?</p>
          ) : null}
        </section>
      </div>
    </div>
  )
}

function V2Board({
  scene,
  incidents,
  selected,
  acked,
  note,
  onSelect,
  onAck,
  onNote,
}: {
  scene: MockScene
  incidents: Incident[]
  selected: Incident | null
  acked: string[]
  note: string
  onSelect: (id: string) => void
  onAck: (id: string) => void
  onNote: (value: string) => void
}) {
  const ranked = [...incidents].sort((a, b) => a.severity.localeCompare(b.severity) || a.ageMin - b.ageMin)
  const radioDown = scene === 'edge'

  return (
    <div className="mock mock-v2">
      <header className="mock-v2-top">
        <div>
          <p className="mock-kicker">Northline field desk</p>
          <strong>Live queue</strong>
        </div>
        <span className="mock-lead">On call · Rhee</span>
      </header>
      <p className="mock-example">{EXAMPLE_LABEL}</p>
      {radioDown ? <p className="mock-radio">{RADIO_DOWN_COPY}</p> : null}
      {incidents.length === 0 ? (
        <div className="mock-empty">
          <p>{EMPTY_COPY}</p>
          <span>Quiet board. Next check is a radio roll, not a score.</span>
        </div>
      ) : (
        <div className="mock-v2-body">
          <ul className="mock-queue">
            {ranked.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  className={item.id === selected?.id ? 'is-on' : ''}
                  onClick={() => onSelect(item.id)}
                >
                  <span className={`sev sev-${item.severity}`}>{item.severity}</span>
                  <span>
                    <b>{item.title}</b>
                    <small>
                      {item.site} · {item.ageMin}m · {item.crew}
                    </small>
                  </span>
                  {acked.includes(item.id) ? <em>Acked</em> : null}
                </button>
              </li>
            ))}
          </ul>
          {selected ? (
            <article className="mock-detail">
              <p className="mock-kicker">{selected.id}</p>
              <h3>{selected.title}</h3>
              <p>{selected.summary}</p>
              <p className="mock-meta">
                {selected.site} · {selected.crew} · radio {selected.radio}
              </p>
              <div className="mock-actions">
                <button
                  type="button"
                  onClick={() => onAck(selected.id)}
                  disabled={acked.includes(selected.id) || (radioDown && selected.radio === 'down')}
                >
                  {acked.includes(selected.id) ? 'Acknowledged' : 'Acknowledge as lead'}
                </button>
                <button type="button" disabled={radioDown}>
                  {radioDown ? 'Assign frozen' : 'Assign crew'}
                </button>
              </div>
              <label>
                Lead note
                <input
                  value={note}
                  onChange={(event) => onNote(event.target.value)}
                  placeholder="Hold crane crew until feeder B is isolated"
                />
              </label>
              {radioDown && selected.radio === 'down' ? (
                <ol className="mock-paper">
                  <li>Log last known span and time.</li>
                  <li>Send runner to River span.</li>
                  <li>Do not assign a second crew onto Channel 3.</li>
                </ol>
              ) : null}
            </article>
          ) : null}
        </div>
      )}
    </div>
  )
}

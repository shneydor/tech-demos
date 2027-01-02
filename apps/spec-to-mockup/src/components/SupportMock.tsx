import { useMemo, useState } from 'react'
import {
  EMPTY_COPY,
  EXAMPLE_LABEL,
  HANDOFF_COPY,
  TICKETS,
  TOOL_DOWN_COPY,
  type Ticket,
} from '../data/engagement.ts'

export type MockDraft = 'v1' | 'v2'
export type MockScene = 'empty' | 'active' | 'handoff' | 'tool'

type Props = {
  draft: MockDraft
  scene: MockScene
}

export function SupportMock({ draft, scene }: Props) {
  const tickets = scene === 'empty' ? [] : TICKETS
  const initialId =
    scene === 'empty' ? null : scene === 'handoff' ? 'TW-191' : scene === 'tool' ? 'TW-187' : 'TW-204'
  const [selectedId, setSelectedId] = useState<string | null>(initialId)
  const [acted, setActed] = useState<Record<string, 'approved' | 'escalated'>>({})

  const selected = useMemo(
    () => tickets.find((item) => item.id === selectedId) ?? null,
    [tickets, selectedId],
  )

  if (draft === 'v1') {
    return <V1Board scene={scene} tickets={tickets} selected={selected} onSelect={setSelectedId} />
  }

  return (
    <V2Board
      scene={scene}
      tickets={tickets}
      selected={selected}
      acted={acted}
      onSelect={setSelectedId}
      onAct={(id, action) => setActed((current) => ({ ...current, [id]: action }))}
    />
  )
}

function V1Board({
  scene,
  tickets,
  selected,
  onSelect,
}: {
  scene: MockScene
  tickets: Ticket[]
  selected: Ticket | null
  onSelect: (id: string) => void
}) {
  return (
    <div className="mock mock-v1">
      <header className="mock-v1-top">
        <strong>Tidewell Support Cloud</strong>
        <nav>
          <span className="is-on">Analytics</span>
          <span>Queue</span>
          <span>Billing</span>
          <span>Copilot</span>
        </nav>
      </header>
      <p className="mock-example">{EXAMPLE_LABEL}</p>
      <div className="mock-v1-kpis">
        <article>
          <span>Deflection</span>
          <b>61%</b>
        </article>
        <article>
          <span>CSAT</span>
          <b>4.6</b>
        </article>
        <article>
          <span>Evals</span>
          <b>none</b>
        </article>
        <article>
          <span>Handoff</span>
          <b>missing</b>
        </article>
      </div>
      <div className="mock-v1-grid">
        <section>
          <h3>Support at a glance</h3>
          <div className="fake-chart" aria-hidden="true">
            <i style={{ height: '40%' }} />
            <i style={{ height: '70%' }} />
            <i style={{ height: '55%' }} />
            <i style={{ height: '88%' }} />
            <i style={{ height: '33%' }} />
            <i style={{ height: '62%' }} />
          </div>
          <p className="mock-v1-copilot">
            Billing copilot: I drafted invoice credits for three accounts. Want me to post them?
          </p>
        </section>
        <section>
          <h3>Tickets (hidden under analytics)</h3>
          {tickets.length === 0 ? (
            <p className="mock-v1-missing">No rows. Empty state not designed.</p>
          ) : (
            <ul>
              {tickets.map((item) => (
                <li key={item.id}>
                  <button type="button" onClick={() => onSelect(item.id)}>
                    {item.id} {item.title}
                  </button>
                </li>
              ))}
            </ul>
          )}
          {selected ? (
            <p className="mock-v1-detail">
              {selected.summary}{' '}
              <button type="button" disabled>
                Auto-reply
              </button>
            </p>
          ) : null}
          {scene === 'handoff' || scene === 'tool' ? (
            <p className="mock-v1-error">No handoff state. Agent replied anyway.</p>
          ) : null}
        </section>
      </div>
    </div>
  )
}

function V2Board({
  scene,
  tickets,
  selected,
  acted,
  onSelect,
  onAct,
}: {
  scene: MockScene
  tickets: Ticket[]
  selected: Ticket | null
  acted: Record<string, 'approved' | 'escalated'>
  onSelect: (id: string) => void
  onAct: (id: string, action: 'approved' | 'escalated') => void
}) {
  const lowConfidence = selected !== null && selected.confidence > 0 && selected.confidence < 0.7
  const toolDown = scene === 'tool' || selected?.tool === 'down'
  const mustEscalate = scene === 'handoff' || lowConfidence

  return (
    <div className="mock mock-v2">
      <header className="mock-v2-top">
        <div>
          <p className="mock-kicker">Tidewell dispatch triage</p>
          <strong>Live ticket queue</strong>
        </div>
        <span className="mock-lead">On shift · Okonkwo</span>
      </header>
      <p className="mock-example">{EXAMPLE_LABEL}</p>
      {scene === 'handoff' ? <p className="mock-radio">{HANDOFF_COPY}</p> : null}
      {scene === 'tool' ? <p className="mock-radio">{TOOL_DOWN_COPY}</p> : null}
      {tickets.length === 0 ? (
        <div className="mock-empty">
          <p>{EMPTY_COPY}</p>
          <span>Quiet board. The next sweep is a queue check, not a dashboard.</span>
        </div>
      ) : (
        <div className="mock-v2-body">
          <ul className="mock-queue">
            {tickets.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  className={item.id === selected?.id ? 'is-on' : ''}
                  onClick={() => onSelect(item.id)}
                >
                  <span className={`sev ${item.confidence < 0.7 ? 'sev-P1' : 'sev-P3'}`}>
                    {item.confidence ? item.confidence.toFixed(2) : '—'}
                  </span>
                  <span>
                    <b>{item.title}</b>
                    <small>
                      {item.account} · {item.ageMin}m · {item.queue}
                    </small>
                  </span>
                  {acted[item.id] ? <em>{acted[item.id]}</em> : null}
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
                {selected.account} · confidence {selected.confidence || 'n/a'} · tool{' '}
                {selected.tool}
              </p>
              <div className="mock-actions">
                <button
                  type="button"
                  disabled={mustEscalate || toolDown || acted[selected.id] !== undefined}
                  onClick={() => onAct(selected.id, 'approved')}
                >
                  Approve
                </button>
                <button
                  type="button"
                  disabled={acted[selected.id] !== undefined}
                  onClick={() => onAct(selected.id, 'escalated')}
                >
                  Escalate
                </button>
              </div>
              {mustEscalate ? <p className="mock-paper">Human handoff required. Approve stays off.</p> : null}
              {toolDown ? <p className="mock-paper">Hold. Do not invent a TMS status.</p> : null}
            </article>
          ) : null}
        </div>
      )}
    </div>
  )
}

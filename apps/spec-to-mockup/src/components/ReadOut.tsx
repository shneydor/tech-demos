import { ENGAGEMENT, EXAMPLE_LABEL, HANDOFF_PACK, ROADMAP_OWNER } from '../data/engagement.ts'
import { exampleRoi, formatUsd } from '../lib/readout.ts'
import { EVAL_THRESHOLD, evalPasses } from '../lib/workflow.ts'

type Props = {
  evalScore: number | null
  roadmap: string[]
}

export function ReadOut({ evalScore, roadmap }: Props) {
  const roi = exampleRoi()
  const score = evalScore ?? 0
  const passed = evalScore !== null && evalPasses(score)

  return (
    <section className="panel readout">
      <div className="panel-head">
        <p className="kicker">Executive Read-Out · {EXAMPLE_LABEL}</p>
        <h2>Tidewell Day 1 demo, eval gate, and 12-month handoff</h2>
        <p>
          {ENGAGEMENT.customer} ({ENGAGEMENT.customerKind}). Use case: {ENGAGEMENT.useCase}. Sponsor:{' '}
          {ENGAGEMENT.sponsor}.
        </p>
      </div>
      <div className="readout-grid">
        <article>
          <p className="kicker">Demo summary</p>
          <p>
            Queue-first support triage for customer dispatch teams. Approve above the confidence
            line. Escalate on low confidence. Hold when TMS data is unavailable.
          </p>
        </article>
        <article>
          <p className="kicker">Eval vs threshold</p>
          <p className="readout-score">
            {evalScore === null ? '—' : `${evalScore}%`} <span>vs {EVAL_THRESHOLD}%</span>
          </p>
          <strong className={passed ? 'pass' : 'fail'}>
            {evalScore === null ? 'Full eval not run yet' : passed ? 'Pass' : 'Below threshold'}
          </strong>
        </article>
        <article>
          <p className="kicker">Example ROI preview</p>
          <p>
            {roi.autonomousTasks} tasks handled autonomously × {formatUsd(roi.unitCostUsd)} unit cost
            = {formatUsd(roi.laborValueUsd)}. Model cost {formatUsd(roi.modelCostUsd)}. Net preview{' '}
            {formatUsd(roi.netUsd)}.
          </p>
          <span className="hint">{roi.label}</span>
        </article>
        <article>
          <p className="kicker">12-month Production Roadmap</p>
          <p>Owner: {ROADMAP_OWNER}</p>
          <ul>
            <li>Harden the support-triage agent against the signed eval set.</li>
            {(roadmap.length ? roadmap : ['Billing automation stays off the Day 1 demo until the charter is reopened.']).map(
              (item) => (
                <li key={item}>{item}</li>
              ),
            )}
          </ul>
        </article>
      </div>
      <div className="handoff-pack">
        <p className="kicker">Handoff pack</p>
        <ul>
          {HANDOFF_PACK.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>
    </section>
  )
}

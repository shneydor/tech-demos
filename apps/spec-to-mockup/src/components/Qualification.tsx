import { ENGAGEMENT, EXAMPLE_LABEL } from '../data/engagement.ts'

export function Qualification() {
  return (
    <section className="qual" aria-label="Qualification strip">
      <p className="kicker">Qualification · {EXAMPLE_LABEL}</p>
      <div className="qual-grid">
        <article>
          <span>Executive sponsor</span>
          <b>{ENGAGEMENT.sponsor}</b>
        </article>
        <article>
          <span>Hours booked</span>
          <b>
            Exec {ENGAGEMENT.execHours}h · Tech {ENGAGEMENT.techHours}h
          </b>
        </article>
        <article>
          <span>Production intent</span>
          <b>{ENGAGEMENT.productionIntent}</b>
        </article>
        <article>
          <span>Eval pass threshold</span>
          <b>{ENGAGEMENT.evalThreshold}% kickoff set</b>
        </article>
      </div>
    </section>
  )
}

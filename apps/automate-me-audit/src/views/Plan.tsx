import type { SharedProps } from '../App'
import { CopyButton, EmptyView, FileCard, SourceTag } from '../components/ui'
import { toMarkdown } from '../lib/markdown'
import { sumHours, type PlanItem, type Roadmap } from '../lib/roadmap'
import { QUADRANT_INFO, round1 } from '../lib/rubric'
import { QUADRANTS, type Quadrant } from '../lib/types'

function today(): string {
  const now = new Date()
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

function download(text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/markdown' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'automate-me-audit.md'
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function Column({ title, note, items }: { title: string; note: string; items: PlanItem[] }) {
  return (
    <section className="column">
      <div className="column-head">
        <h2>{title}</h2>
        <p className="hint">{note}</p>
        <p className="column-hours">
          {items.length ? `about ${round1(sumHours(items))} h a week` : 'No tasks'}
        </p>
      </div>
      <ol>
        {items.map(({ task, quadrant, hours, value }) => (
          <li key={task.id}>
            <a href={`#agents/${task.id}`}>{task.name}</a> <SourceTag source={task.source} />
            <p>
              <i className={`swatch ${quadrant}`} aria-hidden="true" />{' '}
              {QUADRANT_INFO[quadrant].label}
            </p>
            <p className="mono">
              about {round1(hours)} h back, value {value}
            </p>
          </li>
        ))}
      </ol>
    </section>
  )
}

/** One square per hour, filled by the pile that owns most of it. */
function hourSquares(plan: Roadmap): Quadrant[] {
  const count = Math.round(plan.totalHours)
  const squares: Quadrant[] = []
  let edge = 0
  for (const quadrant of QUADRANT_ORDER) {
    edge += plan.hoursByQuadrant[quadrant]
    while (squares.length < Math.min(count, Math.round(edge))) squares.push(quadrant)
  }
  return squares
}
const QUADRANT_ORDER: Quadrant[] = ['automate', 'assist', 'ignore', 'human']

export function Plan({ tasks, loadExample, plan }: SharedProps & { plan: Roadmap }) {
  if (tasks.length === 0) {
    return (
      <>
        <div className="intro">
          <h1>Start with one agent</h1>
        </div>
        <EmptyView title="No plan yet" onExample={loadExample}>
          Add at least one task and the plan builds itself.
        </EmptyView>
      </>
    )
  }

  const markdown = toMarkdown(tasks, today())
  const squares = hourSquares(plan)
  const first = plan.week[0]

  return (
    <>
      <div className="intro plan-intro">
        <div>
          <h1>
            About {round1(plan.reclaimable)} of {round1(plan.totalHours)} hours a week could come
            back
          </h1>
          <p>
            <strong>Estimate.</strong> Hours a week × readiness for everything you automate or
            assist. Nobody measured it.
          </p>
        </div>
        <div className="row">
          <button type="button" className="btn primary" onClick={() => download(markdown)}>
            Download Markdown
          </button>
          <CopyButton text={markdown} label="Copy Markdown" />
        </div>
      </div>

      {first ? (
        <div className="columns">
          <Column
            title="This week"
            note="Your highest-value task. Start here."
            items={plan.week}
          />
          <Column title="This month" note="The next three by value, one a week." items={plan.month} />
          <Column title="Later" note="Everything else worth doing, by value." items={plan.later} />
        </div>
      ) : (
        <p className="notice">
          Nothing is worth handing over yet. Every task is in Keep human or Ignore.{' '}
          <a href="#map">Check the map</a>
        </p>
      )}
      {first && (
        <p className="hint after-columns">
          One at a time, because the carousel says to run each agent “beside your real work for a
          week” before you trust it.
        </p>
      )}

      <div className="plan-lower">
        <section className="hours-grid" aria-labelledby="hours-title">
          <h2 id="hours-title">The same {round1(plan.totalHours)} hours, before and after</h2>
          <div className="squares-pair">
            <div>
              <h3>Before: all yours</h3>
              <div className="squares" aria-hidden="true">
                {squares.map((_, index) => (
                  <i key={index} className="swatch ignore" />
                ))}
              </div>
            </div>
            <div>
              <h3>After: who touches each hour</h3>
              <div className="squares" aria-hidden="true">
                {squares.map((quadrant, index) => (
                  <i key={index} className={`swatch ${quadrant}`} />
                ))}
              </div>
            </div>
          </div>
          <ul className="hours-legend">
            {QUADRANTS.map((quadrant) => (
              <li key={quadrant}>
                <i className={`swatch ${quadrant}`} aria-hidden="true" />{' '}
                {QUADRANT_INFO[quadrant].label}:{' '}
                <strong>{round1(plan.hoursByQuadrant[quadrant])} h</strong>
              </li>
            ))}
          </ul>
          <p className="hint">
            One square is about an hour. Assisted hours still need your review, so not all of them
            come back.
          </p>
        </section>

        {plan.offPlan.length > 0 && (
          <section aria-labelledby="off-title" className="off-plan">
            <h2 id="off-title">Not on the plan</h2>
            <ul>
              {plan.offPlan.map(({ task, quadrant }) => (
                <li key={task.id}>
                  <i className={`swatch ${quadrant}`} aria-hidden="true" /> {task.name}
                  <span className="hint">
                    {QUADRANT_INFO[quadrant].label}, {task.hoursPerWeek} h
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      <FileCard name="automate-me-audit.md" className="export">
        <details>
          <summary>Preview the export</summary>
          <pre tabIndex={0} aria-label="Markdown export preview">
            {markdown}
          </pre>
        </details>
      </FileCard>
    </>
  )
}

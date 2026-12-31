import type { SharedProps } from '../App'
import { EmptyView, QuadrantTag, SourceTag } from '../components/ui'
import {
  explain,
  FREQUENCY,
  QUADRANT_INFO,
  READINESS_FLOOR,
  READINESS_LINE,
  round1,
  scoreTask,
  VALUE_LINE,
  WEIGHTS,
  type Criterion,
} from '../lib/rubric'
import { FREQUENCIES } from '../lib/types'

const CRITERIA: { key: Criterion; label: string; rule: string }[] = [
  { key: 'rules', label: 'Follows rules', rule: '(rules − 1) ÷ 4 × 45' },
  { key: 'judgment', label: 'Needs little judgment', rule: '(5 − judgment) ÷ 4 × 35' },
  { key: 'repetition', label: 'Repeats often', rule: 'From the frequency table' },
  { key: 'inputs', label: 'Inputs are named', rule: '5 if filled in' },
  { key: 'tools', label: 'Tools are named', rule: '5 if filled in' },
]

export function Scores({ tasks, loadExample }: SharedProps) {
  const scored = tasks
    .map((task) => ({ task, score: scoreTask(task) }))
    .sort((a, b) => b.score.value - a.score.value || b.score.readiness - a.score.readiness)

  return (
    <>
      <div className="intro">
        <h1>Every point, in the open</h1>
        <p>
          The carousel asks an AI to sort your week and says “Be honest. Do not flatter me.” This
          demo uses fixed arithmetic instead. The weights are ours, not the carousel’s.
        </p>
      </div>

      {tasks.length === 0 ? (
        <EmptyView title="Nothing to score yet" onExample={loadExample}>
          Add at least one task and its points show up here.
        </EmptyView>
      ) : (
        <section aria-labelledby="scores-title">
          <h2 id="scores-title">Your tasks, highest value first</h2>
          <div className="legend" aria-label="Readiness bar legend">
            {CRITERIA.map(({ key, label }) => (
              <span key={key}>
                <i className={`part ${key}`} aria-hidden="true" /> {label}
              </span>
            ))}
            <span>
              <i className="line-key" aria-hidden="true" /> {READINESS_LINE}, where an agent could work
              alone
            </span>
          </div>
          <ul className="score-list">
            {scored.map(({ task, score }) => (
              <li key={task.id}>
                <div className="score-head">
                  <h3>
                    {task.name} <SourceTag source={task.source} />
                  </h3>
                  <QuadrantTag quadrant={score.quadrant} />
                </div>
                <div className="score-body">
                  <div>
                    <div
                      className="bar"
                      role="img"
                      aria-label={CRITERIA.map(
                        ({ key, label }) => `${label} ${round1(score.parts[key])} of ${WEIGHTS[key]}`,
                      ).join(', ')}
                    >
                      {CRITERIA.map(({ key, label }) => (
                        <i
                          key={key}
                          className={`part ${key}`}
                          style={{ width: `${score.parts[key]}%` }}
                          title={`${label}: ${round1(score.parts[key])} of ${WEIGHTS[key]}`}
                        />
                      ))}
                      <b style={{ left: `${READINESS_LINE}%` }} />
                    </div>
                    <p className="why">
                      {explain(task)}
                      {score.quadrant !== score.suggested &&
                        ` You moved it from ${QUADRANT_INFO[score.suggested].label}.`}
                    </p>
                  </div>
                  <dl className="figures">
                    <div>
                      <dt>Readiness</dt>
                      <dd>{score.readiness}</dd>
                    </div>
                    <div>
                      <dt>Hours saved, est.</dt>
                      <dd>{score.hoursSaved}</dd>
                    </div>
                    <div>
                      <dt>Frequency</dt>
                      <dd>×{score.frequencyWeight}</dd>
                    </div>
                    <div className="total">
                      <dt>Value</dt>
                      <dd>{score.value}</dd>
                    </div>
                  </dl>
                </div>
              </li>
            ))}
          </ul>
          <a className="btn primary" href="#map">
            See them on the map
          </a>
        </section>
      )}

      <section className="rubric" aria-labelledby="rubric-title">
        <h2 id="rubric-title">The rubric</h2>
        <div className="rubric-grid">
          <div>
            <h3>Readiness, 0 to 100</h3>
            <table>
              <thead>
                <tr>
                  <th scope="col">Part</th>
                  <th scope="col">Points</th>
                  <th scope="col" className="num">
                    Max
                  </th>
                </tr>
              </thead>
              <tbody>
                {CRITERIA.map(({ key, label, rule }) => (
                  <tr key={key}>
                    <th scope="row">
                      <i className={`part ${key}`} aria-hidden="true" /> {label}
                    </th>
                    <td>{rule}</td>
                    <td className="num">{WEIGHTS[key]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div>
            <h3>Frequency</h3>
            <table>
              <thead>
                <tr>
                  <th scope="col">How often</th>
                  <th scope="col" className="num">
                    Readiness
                  </th>
                  <th scope="col" className="num">
                    Value
                  </th>
                </tr>
              </thead>
              <tbody>
                {FREQUENCIES.map((key) => (
                  <tr key={key}>
                    <th scope="row">{FREQUENCY[key].label}</th>
                    <td className="num">+{FREQUENCY[key].repetition}</td>
                    <td className="num">×{FREQUENCY[key].weight}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div>
            <h3>Value and result</h3>
            <p>
              Hours saved = hours a week × readiness %. Below {READINESS_FLOOR} readiness it counts
              as 0.
            </p>
            <p>Value = hours saved × frequency.</p>
            <table>
              <thead>
                <tr>
                  <th scope="col">Readiness</th>
                  <th scope="col">Value</th>
                  <th scope="col">Result</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>{READINESS_LINE} or more</td>
                  <td>{VALUE_LINE} or more</td>
                  <td>
                    <QuadrantTag quadrant="automate" />
                  </td>
                </tr>
                <tr>
                  <td>Under {READINESS_LINE}</td>
                  <td>{VALUE_LINE} or more</td>
                  <td>
                    <QuadrantTag quadrant="assist" />
                  </td>
                </tr>
                <tr>
                  <td>Under {READINESS_LINE}</td>
                  <td>Under {VALUE_LINE}</td>
                  <td>
                    <QuadrantTag quadrant="human" />
                  </td>
                </tr>
                <tr>
                  <td>{READINESS_LINE} or more</td>
                  <td>Under {VALUE_LINE}</td>
                  <td>
                    <QuadrantTag quadrant="ignore" />
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
        <p className="hint">
          Saved hours are an estimate. Nobody measured them, and your results will differ.
        </p>
      </section>
    </>
  )
}

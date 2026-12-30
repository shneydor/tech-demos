import { scoreAeo } from '../lib/aeo.ts'

export function AeoPanel({ text }: { text: string }) {
  const report = text.trim() ? scoreAeo(text) : null
  return (
    <section className="panel aeo" aria-labelledby="aeo-title">
      <header>
        <h2 id="aeo-title">AEO check</h2>
        <p className="aeo-score">
          {report ? report.score : '–'}
          <span> / 100</span>
        </p>
      </header>
      <p className="notice">Heuristic demo, not Treg output</p>
      {report ? (
        <ul>
          {report.checks.map((check) => (
            <li key={check.id}>
              <div className="aeo-row">
                <h3>{check.name}</h3>
                <span>
                  {check.score}/{check.max}
                </span>
              </div>
              <span className="aeo-bar" aria-hidden="true">
                <span style={{ inlineSize: `${(check.score / check.max) * 100}%` }} />
              </span>
              <p dir="auto">{check.detail}</p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="hint">
          Three simple rules for whether an answer engine could quote your draft: a clear answer up
          front, named entities, and length. Start writing to see the score.
        </p>
      )}
    </section>
  )
}

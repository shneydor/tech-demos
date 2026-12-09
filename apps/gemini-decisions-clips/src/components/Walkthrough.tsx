const EXAMPLE_ROWS = [
  { phrase: 'people on stage', noul: 0.91 },
  { phrase: 'dark room', noul: 0.18 },
] as const

export function Walkthrough() {
  return (
    <aside className="walkthrough" aria-labelledby="walk-heading">
      <div>
        <h2 id="walk-heading">How a score happens</h2>
        <ol className="steps">
          <li>Paste a Gemini API key. It stays in this browser.</li>
          <li>Tick a check such as “people on stage”, or write your own.</li>
          <li>Score the library. Bars show up after Google answers, and the grid sorts by mean P(yes).</li>
        </ol>
      </div>
      <figure className="example" aria-label="example data, not real API output">
        <figcaption>example data, not real API output</figcaption>
        <ul>
          {EXAMPLE_ROWS.map((row) => (
            <li key={row.phrase}>
              <div className="meter-label">
                <span>{row.phrase}</span>
                <span className="meter-value">{row.noul.toFixed(2)}</span>
              </div>
              <div className="meter-track example-track" aria-hidden="true">
                <div className="meter-fill example-fill" style={{ width: `${row.noul * 100}%` }} />
              </div>
            </li>
          ))}
        </ul>
      </figure>
    </aside>
  )
}

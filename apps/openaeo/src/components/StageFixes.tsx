import type { BuiltAudit } from '../lib/audit.ts'

export function StageFixes({ audit }: { audit: BuiltAudit }) {
  const biggest = Math.max(...audit.lossCounts.map((item) => item.count))
  const leaders = audit.lossCounts.filter((item) => item.count === biggest && item.count > 0)

  return (
    <div className="stack">
      <p className="prose">
        Step 8 writes <code>aeo/report.md</code>. The fix list starts from the loss labels and
        ranks actions by how many buyer prompts each could move. Alternatives, vs, and price
        prompts sit ahead of best, persona, and how-to prompts. Every action below cites counts
        from the example answers. A full report lists 5 to 15 actions.
      </p>
      <p className="note">
        Largest loss label{leaders.length > 1 ? 's' : ''}:{' '}
        {leaders.map((item) => `${item.label} (${item.count})`).join(', ')}. When two actions
        cover the same number of buying prompts, this page breaks the tie by whether that label
        is one of the largest, then by how many lost answers the action covers, then by the
        order of the labels in the scoring reference. The repo states the buying-prompt rule and
        does not give numeric weights. The tie-break is this walkthrough’s, so the order is
        reproducible.
      </p>
      <ol className="fixes">
        {audit.fixes.map((fix) => (
          <li key={fix.id} className="fix">
            <div className="fix-rank">{fix.rank}</div>
            <div>
              <p className="fix-kicker">
                <span className="kind">{fix.kind}</span>
                <span className="pill">{fix.label}</span>
                <span>
                  {fix.buyingPrompts} buying prompt{fix.buyingPrompts === 1 ? '' : 's'}
                  {fix.otherPrompts
                    ? ` · ${fix.otherPrompts} other`
                    : ''}
                </span>
              </p>
              <h3>{fix.title}</h3>
              <p className="prose">{fix.action}</p>
              <blockquote>{fix.evidence}</blockquote>
              <p className="note">Prompts: {fix.promptLine}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  )
}

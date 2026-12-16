import { engineLabel, ofCount, type BuiltAudit } from '../lib/audit.ts'
import { NameGate } from './NameGate.tsx'

const LABEL_BLURB: Record<string, string> = {
  'open ground': 'Recommends no vendor at all.',
  'not in the running': 'Does not name the brand and does not cite its site.',
  'cited, not picked': 'Cites the brand’s site and recommends someone else.',
  'named, not picked': 'Names the brand and recommends someone else.',
  'wrong facts': 'Describes the brand incorrectly.',
}

export function StageScore({ audit }: { audit: BuiltAudit }) {
  const summary = audit.scored.summary
  const positions = audit.scored.answers.filter(
    (row) => row.type !== 'branded' && row.recommendedPosition,
  )
  const maxVoice = Math.max(
    ...Object.values(summary.shareOfVoice).map((value) => Number(value.replace('%', ''))),
    1,
  )

  return (
    <div className="stack">
      <p className="prose">
        Step 3 runs <code>score_answers.py</code>, then a person fills each answer’s recommended
        list. Mention, citation, and recommendation stay separate. Every fraction here is one
        sample per prompt, on discovery prompts only. Branded prompts are out.
      </p>
      <div className="counts">
        <Count label="Recommended" fraction={summary.brandRecommended} hint="Presented as a good choice" />
        <Count label="Mentioned" fraction={summary.brandNamed} hint="Named, including warnings" />
        <Count label="Own site cited" fraction={summary.ownSiteCited} hint="A link to the brand’s domain" />
      </div>
      <div className="split">
        <section className="panel">
          <h3>First place and position</h3>
          <p className="big-line">
            First in the recommended list: <strong>{ofCount(summary.brandRecommendedFirst)}</strong>
          </p>
          <p className="note">One sample per prompt. Position is the place in that hand-filled list, not the order the names happen to appear.</p>
          <ul className="positions">
            {positions.map((row) => (
              <li key={`${row.engine}-${row.id}`}>
                <span>
                  {engineLabel(row.engine)} {row.id}
                </span>
                <strong>{row.recommendedPosition}</strong>
              </li>
            ))}
          </ul>
          <p className="note">
            The script also counts “named first”, which is first-mention order before anyone
            labels recommendations: {ofCount(summary.namedFirst)}. One sample per prompt.
          </p>
        </section>
        <section className="panel">
          <h3>Category words and buyer words</h3>
          <p className="prose">
            The skill treats this gap as the usual main finding. In Jam’s audits, one brand was
            named in 24 of 60 category answers and in 1 of 360 buyer-word answers. Those figures
            are Jam’s, from <code>references/jam-data.md</code>, not this audit.
          </p>
          <div className="gap">
            <Count
              label="Category words"
              fraction={summary.byWords.category?.recommended ?? '0/0'}
              hint="Recommended · one sample per prompt"
            />
            <Count
              label="Buyer words"
              fraction={summary.byWords.buyer?.recommended ?? '0/0'}
              hint="Recommended · one sample per prompt"
            />
          </div>
        </section>
      </div>
      <section className="panel">
        <h3>Share of voice</h3>
        <p className="note">
          The brand’s recommendations divided by every recommendation in the hand-filled lists.
          The script prints one decimal. One sample per prompt.
        </p>
        <ul className="voice">
          {Object.entries(summary.shareOfVoice).map(([name, value]) => (
            <li key={name}>
              <span className="voice-name">{name}</span>
              <span className="voice-track">
                <span
                  className={name === audit.product.brand ? 'voice-fill mine' : 'voice-fill'}
                  style={{ width: `${(Number(value.replace('%', '')) / maxVoice) * 100}%` }}
                />
              </span>
              <span className="voice-num">{value}</span>
            </li>
          ))}
        </ul>
      </section>
      <section className="panel">
        <h3>Why the brand lost each question</h3>
        <p className="prose">
          Each discovery answer that does not recommend {audit.product.brand} gets one label.
          The reference lists five labels and does not say which wins when several could fit.
          This page checks in order: no vendor recommended, then a hand-marked wrong claim, then
          the brand’s own site is cited, then the brand is named, then not in the running.
        </p>
        <ul className="losses">
          {audit.lossCounts.map((item) => (
            <li key={item.label}>
              <span className="loss-count">{item.count}</span>
              <span>
                <strong>{item.label}</strong>
                <small>{LABEL_BLURB[item.label]}</small>
              </span>
            </li>
          ))}
        </ul>
      </section>
      <section className="panel">
        <h3>Citation visibility</h3>
        <p className="prose">
          <code>knowledge/method/scoring.md</code> weights a citation by its place in the
          answer’s source list: 1.0 at position 1, minus 0.1 per step down to 0.1 at position
          10, then 0.05. The score is the sum of those weights divided by the number of
          discovery answers, times 100. Here that is{' '}
          <strong>{trimNumber(summary.visibilityScore)}</strong>. One sample per prompt.
        </p>
        <p className={summary.headline.passes ? 'gate-result yes' : 'gate-result no'}>
          {summary.headline.passes
            ? 'Enough answers to headline a rank.'
            : 'Too few answers to rank. The method asks for 30 eligible answers, 3 citations of the brand, a citation share of at least 3%, and citations on at least 2 engines.'}
        </p>
        <ul className="gates">
          <li>Eligible answers: {summary.headline.eligibleAnswers} (gate is 30)</li>
          <li>Answers that cite the brand: {summary.headline.citingAnswers} (gate is 3)</li>
          <li>
            Citation share: {trimNumber(summary.headline.citationShare * 100)}% (gate is 3%)
          </li>
          <li>Engines that cite the brand: {summary.headline.enginesCiting} (gate is 2)</li>
        </ul>
        {summary.headline.reasons.length > 0 ? (
          <p className="note">Open gates: {summary.headline.reasons.join('; ')}.</p>
        ) : null}
      </section>
      <section className="panel">
        <h3>By engine and by prompt type</h3>
        <p className="note">Recommended rate. One sample per prompt.</p>
        <div className="mini-tables">
          <Mini title="Engine" rows={summary.byEngine} />
          <Mini title="Type" rows={summary.byType} />
        </div>
      </section>
      <NameGate product={audit.product} />
    </div>
  )
}

function Count({ label, fraction, hint }: { label: string; fraction: string; hint: string }) {
  const [hits, total] = fraction.split('/')
  return (
    <div className="count">
      <p className="count-label">{label}</p>
      <p className="count-num">
        <span>{hits}</span>
        <small> of {total}</small>
      </p>
      <p className="count-note">{hint}</p>
      <p className="count-script">script {fraction} · one sample per prompt</p>
    </div>
  )
}

function Mini({
  title,
  rows,
}: {
  title: string
  rows: Record<string, { recommended: string; answers: number }>
}) {
  return (
    <div>
      <h4>{title}</h4>
      <ul className="mini">
        {Object.entries(rows).map(([key, bucket]) => (
          <li key={key}>
            <span>{key}</span>
            <strong>{ofCount(bucket.recommended)}</strong>
          </li>
        ))}
      </ul>
    </div>
  )
}

function trimNumber(value: number): string {
  const rounded = Math.round(value * 1000) / 1000
  return String(rounded)
}

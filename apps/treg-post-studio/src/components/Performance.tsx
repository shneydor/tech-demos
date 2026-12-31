import { Trophy } from 'lucide-react'
import { useState } from 'react'
import { getNetwork, type NetworkId } from '../lib/networks.ts'
import type { LiveResult } from '../lib/live.ts'
import { engagementRate, type SampleResult, type Totals } from '../lib/sample.ts'
import type { Winner } from '../lib/winner.ts'
import { SampleLabel, VariationTag } from './Labels.tsx'
import { LineChart } from './LineChart.tsx'
import { LiveCompare } from './LiveCompare.tsx'

type MetricId = 'impressions' | 'engagement' | 'clicks' | 'comments'

const whole = (value: number) => Math.round(value).toLocaleString('en-US')
const percent = (value: number) => `${(value * 100).toFixed(1)}%`

const METRICS: {
  id: MetricId
  name: string
  read: (stats: Totals) => number
  format: (value: number) => string
}[] = [
  { id: 'impressions', name: 'Impressions', read: (stats) => stats.impressions, format: whole },
  { id: 'engagement', name: 'Engagement rate', read: engagementRate, format: percent },
  { id: 'clicks', name: 'Clicks', read: (stats) => stats.clicks, format: whole },
  { id: 'comments', name: 'Comments', read: (stats) => stats.comments, format: whole },
]

interface Props {
  network: NetworkId | null
  results: SampleResult[]
  winner: Winner | null
  stale: boolean
  live: LiveResult | null
}

export function Performance({ network, results, winner, stale, live }: Props) {
  const [metricId, setMetric] = useState<MetricId>('engagement')
  const [day, setDay] = useState<number | null>(null)
  const metric = METRICS.find((item) => item.id === metricId)!
  const about = network
    ? `Seven invented days on ${getNetwork(network).name.replace(' caption', '')}. The numbers come from a seed, not from how good the writing is.`
    : 'Run the simulated publish to compare seven days of sample results.'
  const winnerId = winner?.result.variation.id ?? null

  return (
    <section id="performance" aria-labelledby="performance-title">
      <header className="section-head">
        <div>
          <h2 id="performance-title">Performance compare</h2>
          <p>{live ? 'Real posts from TREG, kept apart from the simulated variations.' : about}</p>
        </div>
      </header>
      {live && (
        <>
          <LiveCompare result={live} />
          <div className="sample-heading">
            <h3>Simulated variations</h3>
            <p className="hint">{about}</p>
          </div>
        </>
      )}
      {network && results.length > 0 && (
        <>
          {stale && (
            <p className="notice stale">These results belong to an earlier version of your draft or selection.</p>
          )}
          <div className="winner" data-v={winnerId ?? undefined}>
            {winner ? <Trophy aria-hidden="true" /> : null}
            <p>
              {winner
                ? winner.reason
                : 'Only one variation was published, so there is nothing to compare it with.'}
            </p>
            <SampleLabel />
          </div>

          <div className="performance">
            <figure className="panel chart-panel">
              <figcaption>
                <div className="segmented light" role="group" aria-label="Metric">
                  {METRICS.map((item) => (
                    <button
                      type="button"
                      key={item.id}
                      aria-pressed={item.id === metricId}
                      onClick={() => setMetric(item.id)}
                    >
                      {item.name}
                    </button>
                  ))}
                </div>
                <SampleLabel />
              </figcaption>
              <LineChart
                label={metric.name}
                winner={winnerId}
                format={metric.format}
                day={day}
                onDay={setDay}
                series={results.map(({ variation, days }) => ({
                  id: variation.id,
                  letter: variation.letter,
                  name: variation.name,
                  values: days.map(metric.read),
                }))}
              />
              <div className="legend" aria-live="polite">
                <span className="legend-day">{day === null ? '7 days' : `Day ${day + 1}`}</span>
                {results.map(({ variation, days, totals }) => (
                  <span key={variation.id} className="legend-item" data-v={variation.id}>
                    <svg width="22" height="6" aria-hidden="true">
                      <line className="line" x1="0" x2="22" y1="3" y2="3" />
                    </svg>
                    {variation.letter}
                    <strong>{metric.format(metric.read(day === null ? totals : days[day]))}</strong>
                  </span>
                ))}
              </div>
            </figure>

            <div className="panel table-panel">
              <div className="table-head">
                <h3>7-day totals</h3>
                <SampleLabel />
              </div>
              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th scope="col">Variation</th>
                      <th scope="col">Impr.</th>
                      <th scope="col">Eng. rate</th>
                      <th scope="col">Clicks</th>
                      <th scope="col">Comments</th>
                    </tr>
                  </thead>
                  <tbody>
                    {results.map(({ variation, totals }) => (
                      <tr key={variation.id} data-winner={variation.id === winnerId} data-v={variation.id}>
                        <th scope="row">
                          <span className="row-name">
                            <VariationTag id={variation.id} letter={variation.letter} />
                            <span>
                              {variation.name}
                              {variation.id === winnerId && <span className="winner-label">Winner</span>}
                            </span>
                          </span>
                        </th>
                        {METRICS.map(({ id, read, format }) => {
                          const best =
                            results.length > 1 &&
                            results.every((other) => read(totals) >= read(other.totals))
                          return (
                            <td key={id} data-best={best}>
                              {format(read(totals))}
                            </td>
                          )
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="hint">
                Bold is the best in each column. Engagement rate is reactions, comments, and clicks
                divided by impressions.
              </p>
            </div>
          </div>
        </>
      )}
    </section>
  )
}

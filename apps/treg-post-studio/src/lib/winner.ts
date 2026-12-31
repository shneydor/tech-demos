import { engagementRate, type SampleResult } from './sample.ts'

export interface Winner {
  result: SampleResult
  reason: string
}

const label = ({ variation }: SampleResult) => `${variation.letter} (${variation.name})`
const percent = (value: number) => Math.round(value * 1000) / 10

/** Highest engagement rate, then clicks, then comments, then the order given. */
export function selectWinner(results: SampleResult[]): Winner | null {
  if (results.length < 2) return null
  const [first, second] = [...results].sort(
    (a, b) =>
      engagementRate(b.totals) - engagementRate(a.totals) ||
      b.totals.clicks - a.totals.clicks ||
      b.totals.comments - a.totals.comments,
  )
  const rate = percent(engagementRate(first.totals))
  const runnerUp = percent(engagementRate(second.totals))
  const lead = `${label(first)} has the highest engagement rate, ${rate.toFixed(1)}%`

  if (engagementRate(first.totals) === engagementRate(second.totals)) {
    const tieBreak =
      first.totals.clicks !== second.totals.clicks
        ? `wins on clicks, ${first.totals.clicks} to ${second.totals.clicks}`
        : first.totals.comments !== second.totals.comments
          ? `wins on comments, ${first.totals.comments} to ${second.totals.comments}`
          : 'comes first in order'
    return {
      result: first,
      reason: `${label(first)} ties ${label(second)} at ${rate.toFixed(1)}% engagement and ${tieBreak}.`,
    }
  }

  const gap = (rate - runnerUp).toFixed(1)
  const ahead =
    gap === '0.0'
      ? `narrowly ahead of ${label(second)}`
      : `${gap} points ahead of ${label(second)}`
  const widest = results.reduce((a, b) => (b.totals.impressions > a.totals.impressions ? b : a))
  const contrast =
    widest === first
      ? ', and the most impressions too'
      : `, even though ${widest === second ? widest.variation.letter : label(widest)} had more impressions`
  return { result: first, reason: `${lead}, ${ahead}${contrast}.` }
}

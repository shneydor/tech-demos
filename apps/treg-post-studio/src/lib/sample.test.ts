import { describe, expect, test } from 'bun:test'
import { EXAMPLE_DRAFT } from './example.ts'
import { NETWORKS } from './networks.ts'
import { buildCall } from './publish.ts'
import { DAYS, engagementRate, sampleResult, type SampleResult, type Totals } from './sample.ts'
import { generateVariations, VARIATION_META, type VariationId } from './variations.ts'
import { selectWinner } from './winner.ts'

const variations = generateVariations(EXAMPLE_DRAFT, 'linkedin')

describe('sample data', () => {
  test('is identical for identical input', () => {
    expect(sampleResult('linkedin', variations[0])).toEqual(sampleResult('linkedin', variations[0]))
  })

  test('is pinned, so a visitor sees the same numbers on every device', () => {
    expect(sampleResult('linkedin', variations[0]).totals).toEqual({
      impressions: 5422,
      reactions: 151,
      comments: 46,
      clicks: 143,
    })
  })

  test('changes with the text, the variation, and the network', () => {
    const base = sampleResult('linkedin', variations[0]).totals
    expect(sampleResult('x', variations[0]).totals).not.toEqual(base)
    expect(sampleResult('linkedin', { ...variations[0], id: 'list' }).totals).not.toEqual(base)
    expect(sampleResult('linkedin', { ...variations[0], text: 'Other' }).totals).not.toEqual(base)
  })

  test('has seven whole-number days that add up to the totals', () => {
    for (const { id } of NETWORKS) {
      for (const variation of variations) {
        const { days, totals } = sampleResult(id, variation)
        expect(days.map(({ day }) => day)).toEqual(Array.from({ length: DAYS }, (_, i) => i + 1))
        for (const key of ['impressions', 'reactions', 'comments', 'clicks'] as const) {
          expect(days.every((day) => Number.isInteger(day[key]) && day[key] >= 0)).toBe(true)
          expect(days.reduce((sum, day) => sum + day[key], 0)).toBe(totals[key])
        }
        expect(engagementRate(totals)).toBeGreaterThan(0)
        expect(engagementRate(totals)).toBeLessThan(1)
      }
    }
  })
})

describe('winner', () => {
  const result = (id: VariationId, totals: Totals): SampleResult => ({
    variation: { id, ...VARIATION_META[id], text: id, note: '', trimmed: false },
    days: [],
    totals,
  })

  test('has the highest engagement rate, not the most impressions', () => {
    const winner = selectWinner([
      result('hook', { impressions: 9000, reactions: 90, comments: 9, clicks: 81 }),
      result('short', { impressions: 1000, reactions: 30, comments: 5, clicks: 15 }),
    ])!
    expect(winner.result.variation.id).toBe('short')
    expect(winner.reason).toBe(
      'B (Shorter) has the highest engagement rate, 5.0%, 3.0 points ahead of A (Hook first), even though A had more impressions.',
    )
  })

  test('breaks a tie on clicks, then comments, then order', () => {
    const byClicks = selectWinner([
      result('hook', { impressions: 1000, reactions: 40, comments: 5, clicks: 5 }),
      result('short', { impressions: 1000, reactions: 20, comments: 5, clicks: 25 }),
    ])!
    expect(byClicks.result.variation.id).toBe('short')
    expect(byClicks.reason).toContain('wins on clicks, 25 to 5')

    const byComments = selectWinner([
      result('hook', { impressions: 1000, reactions: 40, comments: 5, clicks: 5 }),
      result('list', { impressions: 1000, reactions: 35, comments: 10, clicks: 5 }),
    ])!
    expect(byComments.result.variation.id).toBe('list')
    expect(byComments.reason).toContain('wins on comments, 10 to 5')

    const same = { impressions: 1000, reactions: 40, comments: 5, clicks: 5 }
    expect(selectWinner([result('question', same), result('list', same)])!.result.variation.id).toBe('question')
  })

  test('needs at least two results and does not reorder its input', () => {
    expect(selectWinner([])).toBeNull()
    expect(selectWinner([sampleResult('x', variations[0])])).toBeNull()
    const results = variations.map((variation) => sampleResult('x', variation))
    selectWinner(results)
    expect(results.map(({ variation }) => variation.id)).toEqual(['hook', 'short', 'question', 'list'])
  })
})

describe('simulated calls', () => {
  test('always say they are simulated and match the sample data', () => {
    for (const variation of variations) {
      const publish = buildCall('publish', 'linkedin', variation)
      const metrics = buildCall('metrics', 'linkedin', variation)
      for (const part of [publish.request, publish.response, metrics.request, metrics.response]) {
        expect(part).toMatchObject({ simulated: true })
      }
      expect(publish.response).toMatchObject({ posted: false, post_url: null })
      expect(metrics.response).toMatchObject({
        sample_data: true,
        totals: { clicks: sampleResult('linkedin', variation).totals.clicks },
      })
    }
  })
})

import { describe, expect, test } from 'bun:test'
import { products } from '../data/products.ts'
import { buildAudit, coveredLossKeys } from './audit.ts'
import { gateBrandMention, loadPrompts, rankQuality, sharePercent } from './score.ts'

const quillkeep = products[0]
const sable = products[1]
const quill = buildAudit(quillkeep)
const sableAudit = buildAudit(sable)

describe('prompt rules from references/prompts.md', () => {
  test('every discovery type is present and branded prompts stay out of the type list used for scoring', () => {
    for (const product of products) {
      const rows = loadPrompts(product.promptsMarkdown)
      const discovery = rows.filter((row) => row.type !== 'branded')
      const types = new Set(discovery.map((row) => row.type))
      for (const type of ['best', 'persona', 'alternatives', 'vs', 'price', 'howto']) {
        expect(types.has(type)).toBe(true)
      }
      expect(discovery.filter((row) => row.words === 'category').length).toBeGreaterThanOrEqual(2)
      for (const row of discovery) {
        expect(row.prompt.toLowerCase().includes(product.brand.toLowerCase())).toBe(false)
      }
      expect(rows.filter((row) => row.type === 'branded').map((row) => row.id)).toEqual(['b01', 'b02'])
    }
  })
})

describe('Quillkeep score', () => {
  test('discovery totals, words gap, and branded exclusion', () => {
    const summary = quill.scored.summary
    expect(summary.discoveryAnswers).toBe(16)
    expect(summary.brandRecommended).toBe('3/16')
    expect(summary.brandRecommendedFirst).toBe('2/16')
    expect(summary.brandNamed).toBe('8/16')
    expect(summary.ownSiteCited).toBe('3/16')
    expect(summary.byWords.category.recommended).toBe('3/6')
    expect(summary.byWords.buyer.recommended).toBe('0/10')
    expect(summary.shareOfVoice.Quillkeep).toBe('16.7%')
    expect(summary.shareOfVoice.Northbooks).toBe('38.9%')
    expect(summary.shareOfVoice.Tillbound).toBe('44.4%')
    expect(summary.brandPositionsWhenRecommended).toEqual(['2 of 3', '1 of 2', '1 of 2'])
    expect(summary.visibilityScore).toBe(18.75)
    expect(summary.headline.passes).toBe(false)
    expect(summary.headline.reasons).toContain('fewer than 30 eligible answers')
    const branded = quill.scored.answers.filter((row) => row.type === 'branded')
    expect(branded).toHaveLength(4)
    expect(branded.every((row) => row.loss === null)).toBe(true)
  })

  test('positions come from the recommended list, and a URL is not a name', () => {
    const p01 = quill.scored.answers.find((row) => row.engine === 'chatgpt' && row.id === 'p01')
    expect(p01?.recommendedPosition).toBe('2 of 3')
    expect(p01?.namedInOrder).toEqual(['Northbooks', 'Quillkeep', 'Tillbound'])
    const p04 = quill.scored.answers.find((row) => row.engine === 'chatgpt' && row.id === 'p04')
    expect(p04?.brandNamed).toBe(false)
    expect(p04?.namedInOrder).toEqual(['Northbooks', 'Tillbound'])
    expect(p04?.recommendedMatched).toEqual(['Tillbound'])
    expect(p04?.loss).toBe('not in the running')
  })

  test('stationery sentence is skipped and the $79 answers are wrong facts', () => {
    const stationery = quill.scored.answers.find(
      (row) => row.engine === 'perplexity' && row.id === 'p04',
    )
    expect(stationery?.brandNamed).toBe(false)
    expect(stationery?.mentionsSkipped.length).toBeGreaterThan(0)
    const wrong = quill.scored.answers.filter((row) => row.id === 'p08')
    expect(wrong.map((row) => row.loss)).toEqual(['wrong facts', 'wrong facts'])
    expect(wrong.every((row) => row.ownSiteCited === false)).toBe(true)
  })

  test('cited, not picked is separate from a recommendation on the other sample', () => {
    const chatgpt = quill.scored.answers.find((row) => row.engine === 'chatgpt' && row.id === 'p06')
    const perplexity = quill.scored.answers.find(
      (row) => row.engine === 'perplexity' && row.id === 'p06',
    )
    expect(chatgpt?.loss).toBe('cited, not picked')
    expect(chatgpt?.ownSourcePosition).toBe(1)
    expect(perplexity?.scriptLabel).toBe('recommended')
    expect(perplexity?.recommendedPosition).toBe('1 of 2')
  })

  test('memory answer has no citation and is open ground', () => {
    const memory = quill.scored.answers.find((row) => row.engine === 'chatgpt' && row.id === 'p07')
    expect(memory?.searched).toBe(false)
    expect(memory?.loss).toBe('open ground')
  })
})

describe('Sable Relay score', () => {
  test('one recommendation, and the alias gate skips the coat', () => {
    const summary = sableAudit.scored.summary
    expect(summary.brandRecommended).toBe('1/16')
    expect(summary.brandRecommendedFirst).toBe('1/16')
    expect(summary.brandNamed).toBe('3/16')
    expect(summary.ownSiteCited).toBe('2/16')
    expect(summary.byWords.category.recommended).toBe('1/6')
    expect(summary.byWords.buyer.recommended).toBe('0/10')
    expect(summary.visibilityScore).toBe(11.875)
    expect(summary.headline.passes).toBe(false)
    expect(summary.headline.reasons).toContain('fewer than 3 answers cite the brand')
    const coat = sableAudit.scored.answers.find((row) => row.engine === 'perplexity' && row.id === 'p04')
    expect(coat?.brandNamed).toBe(false)
    expect(coat?.mentionsSkipped.some((sentence) => /coat/i.test(sentence))).toBe(true)
    const homepage = sableAudit.scored.answers.find((row) => row.engine === 'chatgpt' && row.id === 'p01')
    expect(homepage?.loss).toBe('cited, not picked')
    expect(homepage?.ownSourcePosition).toBe(2)
    expect(rankQuality(2)).toBe(0.9)
  })
})

describe('fix ranking', () => {
  test('every lost answer is on exactly one fix, and buying prompts sort first', () => {
    for (const product of products) {
      const audit = buildAudit(product)
      const losses = audit.scored.answers.filter((row) => row.loss).map((row) => `${row.engine}/${row.id}`)
      const covered = coveredLossKeys(product, audit.scored)
      expect(covered.slice().sort()).toEqual(losses.slice().sort())
      expect(new Set(covered).size).toBe(covered.length)
      const buying = audit.fixes.filter((fix) => fix.buyingPrompts > 0)
      const general = audit.fixes.filter((fix) => fix.buyingPrompts === 0)
      if (buying.length && general.length) {
        expect(Math.max(...buying.map((fix) => fix.rank))).toBeLessThan(
          Math.min(...general.map((fix) => fix.rank)),
        )
      }
      for (const fix of audit.fixes) {
        expect(fix.action).not.toMatch(/\d+ of \d+/)
        expect(fix.evidence).toMatch(/One sample per prompt/)
        expect(fix.evidence).toContain(' of ')
      }
    }
  })

  test('Quillkeep and Sable fix order follow the rank key', () => {
    expect(quill.fixes.map((fix) => fix.id)).toEqual([
      'alternatives',
      'vs',
      'correction',
      'pricing',
      'buyer-page',
    ])
    expect(sableAudit.fixes.map((fix) => fix.id)).toEqual([
      'pricing',
      'alternatives',
      'youtube',
      'buyer-page',
      'homepage',
      'roundup',
    ])
  })
})

describe('name gate and percent formatting', () => {
  test('the gate matches the scorer and percents match the script format', () => {
    expect(gateBrandMention('Quillkeep invoices publishers at $29 a month.', quillkeep).counted).toBe(
      true,
    )
    expect(
      gateBrandMention('Quillkeep Stationery ships paper goods.', quillkeep).counted,
    ).toBe(false)
    expect(
      gateBrandMention('See https://quillkeep.example/pricing for the plan.', quillkeep).counted,
    ).toBe(false)
    expect(gateBrandMention('A roundup (quillkeep.example) lists it.', quillkeep).counted).toBe(
      false,
    )
    expect(sharePercent(3, 18)).toBe('16.7%')
    expect(sharePercent(7, 18)).toBe('38.9%')
    expect(sharePercent(8, 18)).toBe('44.4%')
    expect(sharePercent(1, 2)).toBe('50.0%')
  })
})

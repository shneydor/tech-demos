import { describe, expect, test } from 'bun:test'
import raw from '../hooks.json'
import { ENTRIES, STYLES, entryFor } from './catalog.ts'
import { diffWords } from './diff.ts'
import { FACT_KEYS, readDetailFacts, readDraftFacts } from './facts.ts'
import { AUDIENCES, matchTemplate, rewrite, type RewriteInput } from './rewrite.ts'
import { SLOTS } from './slots.ts'
import { whyItWorks } from './styleNotes.ts'
import { fillTemplate, slotLabels } from './template.ts'
import { checkVoice } from './voiceGuard.ts'

const SAMPLE = 'We tried AI agents in code review and learned a lot'

function run(input: Partial<RewriteInput>) {
  return rewrite({ draft: SAMPLE, detail: '', audience: 'VP R&D', styles: [], guardOn: true, ...input })
}

describe('catalog', () => {
  test('has 19 styles, 114 unique templates, and every number inside its range', () => {
    expect(STYLES.map((s) => s.style)).toEqual(Array.from({ length: 19 }, (_, i) => i + 1))
    expect(new Set(ENTRIES.map((e) => e.template.n)).size).toBe(114)
    for (const { template, style } of ENTRIES) {
      expect(template.n).toBeGreaterThanOrEqual(style.range[0])
      expect(template.n).toBeLessThanOrEqual(style.range[1])
      expect(slotLabels(template.text).length).toBeGreaterThan(0)
    }
  })

  test('ranges cover 1 to 500 with no gaps', () => {
    let next = 1
    for (const { range } of STYLES) {
      expect(range[0]).toBe(next)
      next = range[1] + 1
    }
    expect(next).toBe(501)
  })

  test('keeps the supplied null explanations and supplies a separate note', () => {
    expect(raw.categories.every((c) => c.why_it_works === null)).toBe(true)
    for (const style of STYLES) expect(whyItWorks(style).length).toBeGreaterThan(20)
  })

  test('the slot map matches every placeholder of every template', () => {
    expect(Object.keys(SLOTS).length).toBe(114)
    for (const { template } of ENTRIES) {
      expect([template.n, SLOTS[template.n].length]).toEqual([template.n, slotLabels(template.text).length])
      for (const key of SLOTS[template.n].flat()) expect(FACT_KEYS).toContain(key)
    }
  })
})

describe('fillTemplate', () => {
  test('keeps the placeholder for empty and blank values', () => {
    const { text } = entryFor(1).template
    expect(fillTemplate(text, [])).toBe(text)
    expect(fillTemplate(text, ['  ', '4 hours'])).toBe("I went from [starting point] to 4 hours. Here's what changed.")
  })
})

describe('reading a draft', () => {
  test('finds topic and verb forms in the sample', () => {
    expect(readDraftFacts(SAMPLE)).toEqual({
      topic: 'AI agents in code review',
      action: 'try AI agents in code review',
      doing: 'trying AI agents in code review',
      did: 'tried AI agents in code review',
    })
  })

  test('a negated draft never yields an action', () => {
    for (const draft of ['We never tried AI agents in code review', "We didn't use feature flags"]) {
      const facts = readDraftFacts(draft)
      expect(facts.topic).toBeDefined()
      expect([facts.action, facts.doing, facts.did]).toEqual([undefined, undefined, undefined])
    }
  })

  test('reads opinions, lessons, costs, tenure and from/to pairs', () => {
    expect(readDraftFacts('I think most platform teams should own fewer tools.').claim).toBe(
      'most platform teams should own fewer tools',
    )
    const lost = readDraftFacts('We lost 6 weeks to a bad migration and learned that rollback plans need owners')
    expect(lost.cost).toBe('6 weeks')
    expect(lost.lesson).toBe('that rollback plans need owners')
    expect(readDraftFacts('After 12 years of running platform teams I have opinions')).toMatchObject({
      years: '12',
      doing: 'running platform teams',
    })
    expect(readDetailFacts('cut review time from 3 days to 4 hours')).toMatchObject({
      from: '3 days',
      to: '4 hours',
      outcomeAction: 'cut review time from 3 days to 4 hours',
    })
  })

  test('does not mistake a noun for a verb in the detail', () => {
    const facts = readDetailFacts('Review time dropped from 3 days to 4 hours')
    expect(facts.outcomeAction).toBeUndefined()
    expect(facts.from).toBe('3 days')
  })

  test('a saving is never read as money earned', () => {
    expect(readDetailFacts('saved $40k in 3 months').earned).toBeUndefined()
    expect(readDetailFacts('made $40k in 3 months').earned).toBe('$40k')
  })

  test('gives up on a draft with nothing to hold on to', () => {
    expect(readDraftFacts('It was great')).toEqual({})
  })
})

describe('rewrite', () => {
  const drafts: [string, string][] = [
    [SAMPLE, ''],
    [SAMPLE, 'Review time dropped from 3 days to 4 hours'],
    ['We moved our nightly builds to GitHub Actions', 'cut build time from 40 minutes to 9 minutes'],
    ['AI code review is only as good as the team that owns it', ''],
    ['Kubernetes upgrades', ''],
    ['How do you onboard a senior engineer?', ''],
    ['It was great', ''],
  ]

  test('returns 3 to 5 different hooks for every audience, guard state and single style', () => {
    for (const [draft, detail] of drafts) {
      for (const audience of AUDIENCES) {
        for (const guardOn of [true, false]) {
          const { hooks } = run({ draft, detail, audience, guardOn })
          expect(hooks.length).toBeGreaterThanOrEqual(3)
          expect(hooks.length).toBeLessThanOrEqual(5)
          expect(new Set(hooks.map((h) => h.entry.template.n)).size).toBe(hooks.length)
        }
      }
      for (const { style, fit } of STYLES) {
        const { hooks } = run({ draft, detail, styles: [style], guardOn: fit !== 'low' })
        expect(hooks.length).toBeGreaterThanOrEqual(3)
        expect(hooks.every((h) => h.entry.style.style === style)).toBe(true)
      }
    }
  })

  test('every word comes from the template, the draft or the detail', () => {
    const stem = (word: string) => word.toLowerCase().replace(/[^\p{L}\p{N}$%]/gu, '').replace(/y/g, 'i').slice(0, 3)
    const stems = (text: string) => text.split(/\s+/).map(stem)
    for (const [draft, detail] of drafts) {
      for (const { style } of STYLES) {
        for (const hook of run({ draft, detail, styles: [style], guardOn: false, audience: 'General' }).hooks) {
          const allowed = new Set(stems(`${hook.entry.template.text} ${draft} ${detail}`))
          expect(stems(hook.text).filter((word) => !allowed.has(word))).toEqual([])
        }
      }
    }
  })

  test("a template's own example values are never presented as results", () => {
    for (const hook of run({ styles: [6] }).hooks) {
      for (const label of hook.text.match(/\$\d[\d,.k]*/g) ?? []) {
        expect(hook.text.includes(`$0`) || hook.text.includes(`[${label}`)).toBe(true)
      }
    }
  })

  test('the guard puts high fit first and hides low fit; off brings one back with a warning', () => {
    const on = run({}).hooks
    expect(on.every((h) => h.entry.style.fit === 'high' && h.flags.length === 0)).toBe(true)
    const off = run({ guardOn: false }).hooks
    const low = off.filter((h) => h.entry.style.fit === 'low')
    expect(low.length).toBeGreaterThan(0)
    expect(low.every((h) => h.flags.some((f) => f.kind === 'fit'))).toBe(true)
  })

  test('audience changes the order', () => {
    const lead = AUDIENCES.map((audience) => run({ audience }).hooks[0].entry.style.style)
    expect(new Set(lead).size).toBeGreaterThan(1)
  })

  test("adds an unused detail in the writer's words, once", () => {
    const { hooks } = run({ detail: 'Review time dropped from 3 days to 4 hours' })
    const withDetail = hooks.filter((h) => h.addedDetail)
    expect(withDetail.length).toBeGreaterThan(0)
    for (const hook of withDetail) expect(hook.text.endsWith('. Review time dropped from 3 days to 4 hours.') || hook.text.endsWith('? Review time dropped from 3 days to 4 hours.')).toBe(true)
  })

  test('recognises a hook sent from the Playground and does not offer it back', () => {
    const draft = 'One conversation completely changed how I approach AI agents in code review.'
    expect(matchTemplate(draft)?.template.n).toBe(57)
    const { facts, hooks } = run({ draft })
    expect(facts.topic).toBe('AI agents in code review')
    expect(hooks.some((h) => h.entry.template.n === 57)).toBe(false)
  })

  test('an untouched template carries no facts', () => {
    expect(run({ draft: entryFor(294).template.text }).facts).toEqual({})
  })
})

describe('diffWords', () => {
  test('keeps shared words, marks new ones, and isolates placeholders', () => {
    const { before, after } = diffWords('We tried AI agents.', 'When I tried AI agents in [place]:')
    expect(before).toEqual([
      { text: 'We', state: 'changed' },
      { text: 'tried AI agents.', state: 'kept' },
    ])
    expect(after).toEqual([
      { text: 'When I', state: 'changed' },
      { text: 'tried AI agents', state: 'kept' },
      { text: 'in', state: 'changed' },
      { text: '[place]:', state: 'blank' },
    ])
  })
})

describe('voice guard', () => {
  test('flags every requested term and its inflections', () => {
    const terms = [
      'leverage', 'leveraging', 'seamless', 'seamlessly', 'game-changing', 'game changer', 'synergy',
      'cutting-edge', 'revolutionize', 'revolutionised', 'empower', 'empowering', 'holistic', 'streamline',
      'streamlined', 'deep dive', 'deep-dive', 'stop scrolling', 'read this twice', 'save this', 'comment below',
      'a — b', 'a -- b',
    ]
    for (const term of terms) expect([term, checkVoice(`x ${term} y`).length]).toEqual([term, 1])
  })

  test('leaves plain writing and single hyphens alone', () => {
    expect(checkVoice('We cut a 3-step review to one step - and saved 4 hours.')).toEqual([])
  })

  test('reports a repeated term once', () => {
    expect(checkVoice('Leverage what you leverage').length).toBe(1)
  })
})

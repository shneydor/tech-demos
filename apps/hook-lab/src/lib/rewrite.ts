import { ENTRIES, type Entry, type Fit, type Template } from './catalog.ts'
import { readDetailFacts, readDraftFacts, readSlotValue, type FactKey, type Facts } from './facts.ts'
import { SLOTS } from './slots.ts'
import { capitalise, countBlanks, fillTemplate, parseTemplate, startsSentence } from './template.ts'
import { checkVoice, type Flag } from './voiceGuard.ts'

export const AUDIENCES = ['VP R&D', 'CTO', 'C-level', 'General'] as const
export type Audience = (typeof AUDIENCES)[number]

type AudienceProfile = { leansTo: number[]; group?: string; groups?: string; blurb: string }

/** `leansTo` lists style numbers in the order this reader tends to respond to. */
export const AUDIENCE_PROFILES: Record<Audience, AudienceProfile> = {
  'VP R&D': {
    leansTo: [15, 12, 7, 3],
    group: 'VP R&D',
    groups: 'VPs of R&D',
    blurb: 'Leads with how the work got done.',
  },
  CTO: {
    leansTo: [12, 4, 6, 15],
    group: 'CTO',
    groups: 'CTOs',
    blurb: 'Leads with comparisons and clear positions.',
  },
  'C-level': {
    leansTo: [2, 6, 15, 14],
    group: 'C-level leader',
    groups: 'C-level leaders',
    blurb: 'Leads with cost, numbers and outcomes.',
  },
  General: { leansTo: [3, 13, 1, 11], blurb: 'Leads with a moment or a question.' },
}

export const MAX_HOOKS = 5

export type RewriteInput = {
  draft: string
  detail: string
  audience: Audience
  styles: readonly number[]
  guardOn: boolean
}

export type Hook = {
  entry: Entry
  /** Values per placeholder, ready to load into the Playground. */
  values: (string | undefined)[]
  text: string
  blanks: number
  addedDetail: boolean
  flags: Flag[]
}

export type RewriteResult = { facts: Facts; hooks: Hook[] }

function escapeRegex(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

type TemplateMatch = { template: Template; values: string[]; rest: string }

/** Recognise a draft that is already a filled hook from the catalog, e.g. sent over from the Playground. */
export function matchTemplate(draft: string): TemplateMatch | undefined {
  const flat = draft.replace(/\s+/g, ' ').trim()
  for (const { template } of ENTRIES) {
    const pattern = parseTemplate(template.text)
      .map((part) => (part.kind === 'text' ? escapeRegex(part.value) : '(.+?)'))
      .join('')
    const tail = /[.?]$/.test(template.text) ? '(?:\\s+(.+))?' : '()'
    const match = flat.match(new RegExp(`^${pattern}${tail}$`, 'i'))
    if (match) return { template, values: match.slice(1, -1), rest: match.at(-1) ?? '' }
  }
  return undefined
}

function factsFromMatch({ template, values }: TemplateMatch): Facts {
  let facts: Facts = {}
  values.forEach((value, i) => {
    if (/^\[.*\]$/.test(value)) return
    facts = { ...readSlotValue(SLOTS[template.n][i][0], value), ...facts }
  })
  return facts
}

// Templates whose own wording claims a lot rank below calmer ones in the same style,
// and #295 ranks up because it keeps the writer's own past tense. #320 is a last-resort question.
const BIAS: Record<number, number> = { 33: -6, 56: -6, 427: -6, 477: -6, 320: -1, 295: 1 }

const FIT_RANK: Record<Fit, number> = { high: 0, medium: 1, low: 2 }

// A stated opinion, lesson, cost or problem is the most specific thing in a draft.
const SPECIFIC = new Set<FactKey>(['claim', 'lesson', 'cost', 'problem'])

type Candidate = Hook & { score: number; tier: number }

function buildCandidate(entry: Entry, facts: Facts, detailFacts: Facts, input: RewriteInput): Candidate {
  const { template, style } = entry
  let filled = 0
  let usedDetail = false
  let usedSpecific = false
  const values = SLOTS[template.n].map((keys, index) => {
    const key = keys.find((k: FactKey) => facts[k])
    if (!key) return undefined
    const value = facts[key] as string
    if (key !== 'group' && key !== 'groups') filled += 1
    if (detailFacts[key] === value) usedDetail = true
    if (SPECIFIC.has(key)) usedSpecific = true
    return startsSentence(template.text, index) ? capitalise(value) : value
  })

  let text = fillTemplate(template.text, values)
  const detail = input.detail.replace(/\s+/g, ' ').trim()
  const addedDetail = detail !== '' && !usedDetail && /[.?]$/.test(template.text)
  if (addedDetail) text += ` ${capitalise(detail)}${/[.!?]$/.test(detail) ? '' : '.'}`

  const lean = AUDIENCE_PROFILES[input.audience].leansTo.indexOf(style.style)
  const score =
    (filled / values.length) * 10 +
    (lean === -1 ? 0 : 4 - lean) +
    (usedDetail ? 3 : addedDetail ? 1 : 0) +
    (usedSpecific ? 4 : 0) +
    (BIAS[template.n] ?? 0)

  return {
    entry,
    values,
    text,
    blanks: countBlanks(text),
    addedDetail,
    flags: checkVoice(text, style.fit),
    score,
    tier: (filled > 0 ? 0 : 10) + (input.guardOn ? FIT_RANK[style.fit] : 0),
  }
}

export function rewrite(input: RewriteInput): RewriteResult {
  const match = matchTemplate(input.draft)
  const draftFacts = match ? factsFromMatch(match) : readDraftFacts(input.draft)
  const detailFacts = readDetailFacts(input.detail || match?.rest || '')
  const { group, groups } = AUDIENCE_PROFILES[input.audience]
  const facts: Facts = { ...draftFacts, ...detailFacts }
  const withDetail = { ...input, detail: input.detail || match?.rest || '' }

  const candidates = ENTRIES.filter(({ template, style }) => {
    if (template.n === match?.template.n) return false
    if (input.styles.length > 0 && !input.styles.includes(style.style)) return false
    // The catalog itself contains bait wording (#188, #449), so the guard screens templates too.
    return !input.guardOn || checkVoice(template.text, style.fit).length === 0
  })
    .map((entry) => buildCandidate(entry, { ...facts, group, groups }, detailFacts, withDetail))
    .sort((a, b) => a.tier - b.tier || b.score - a.score || a.entry.template.n - b.entry.template.n)

  const picked: Candidate[] = []
  const pool = [...candidates]
  while (picked.length < MAX_HOOKS && pool.length > 0) {
    const usedThisRound = new Set<number>()
    for (const candidate of [...pool]) {
      if (picked.length === MAX_HOOKS) break
      if (usedThisRound.has(candidate.entry.style.style)) continue
      usedThisRound.add(candidate.entry.style.style)
      picked.push(candidate)
      pool.splice(pool.indexOf(candidate), 1)
    }
  }

  // With the guard off, always show one low-fit hook so the difference is visible.
  if (!input.guardOn && !picked.some((hook) => hook.entry.style.fit === 'low')) {
    const bait = pool.find((hook) => hook.entry.style.fit === 'low')
    if (bait) picked[picked.length - 1] = bait
  }

  return { facts, hooks: picked }
}

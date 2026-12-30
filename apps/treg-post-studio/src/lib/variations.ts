import { fitsNetwork, type NetworkId } from './networks.ts'
import {
  capitalize,
  countWords,
  isHebrew,
  largestFitting,
  parseDraft,
  truncate,
  type ParsedDraft,
  type Sentence,
} from './text.ts'

export type VariationId = 'hook' | 'short' | 'question' | 'list'

export interface Variation {
  id: VariationId
  letter: string
  name: string
  text: string
  note: string
  trimmed: boolean
}

export const VARIATION_META: Record<VariationId, { letter: string; name: string }> = {
  hook: { letter: 'A', name: 'Hook first' },
  short: { letter: 'B', name: 'Shorter' },
  question: { letter: 'C', name: 'Question ending' },
  list: { letter: 'D', name: 'List format' },
}

interface Blocks {
  lead: Sentence | null
  isolateLead: boolean
  body: Sentence[]
  minBody: number
  question: string
  hashtags: string
}

const DANGLING_OPENER = /^(?:and|but|so|it|this|that|these|those|they|he|she|then|also|which)\b/i
const FILLERS: [RegExp, string][] = [
  [/\bin order to\b/gi, 'to'],
  [/\bdue to the fact that\b/gi, 'because'],
  [/\bat this point in time\b/gi, 'now'],
  [/\bevery single\b/gi, 'every'],
  [/^(?:i think|i believe|i feel like)(?: that)?\s+/gi, ''],
  [
    /(?<!\b(?:not|never)\s|n['’]t\s)\b(?:basically|actually|really|very|just|simply|literally|honestly|definitely)\b,?\s*/gi,
    '',
  ],
]

export function hookScore(sentence: string): number {
  const words = countWords(sentence)
  let score = 0
  if (/\d/.test(sentence)) score += 3
  if (/\?["'”’)]*$/.test(sentence)) score += 2
  if (words >= 3 && words <= 12) score += 2
  if (/\b(?:never|stop|without|instead|free|wrong|nobody|mistake)\b/i.test(sentence)) score += 1
  if (words > 25) score -= 2
  if (words < 3) score -= 2
  if (DANGLING_OPENER.test(sentence)) score -= 4
  return score
}

function hookReason(sentence: string): string {
  if (/\d/.test(sentence)) return 'it has a number'
  if (/\?["'”’)]*$/.test(sentence)) return 'it asks a question'
  return 'it is the punchiest line'
}

export function stripFillers(sentence: string): { text: string; removed: number } {
  let removed = 0
  let text = sentence
  for (const [pattern, replacement] of FILLERS) {
    text = text.replace(pattern, () => {
      removed += 1
      return replacement
    })
  }
  if (removed === 0) return { text: sentence, removed }
  text = text
    .replace(/\s+([,.!?;:])/g, '$1')
    .replace(/\s{2,}/g, ' ')
    .trim()
  return { text: capitalize(text), removed }
}

const QUESTIONS: { match: RegExp; en: string; he: string }[] = [
  {
    match: /\b(?:learned|learnt|lessons?|mistakes?|failed)\b|למדתי|למדנו|לקחים|טעות/i,
    en: 'What did you learn the hard way?',
    he: 'מה אתם למדתם בדרך הקשה?',
  },
  {
    match: /\b(?:tools?|agents?|apis?|automat\w*|workflows?)\b|כלים|סוכן|סוכנים|אוטומציה/i,
    en: 'What would you automate first?',
    he: 'מה הייתם הופכים לאוטומטי קודם?',
  },
  {
    match: /\b(?:teams?|support|customers?|clients?|hiring)\b|צוות|לקוחות/i,
    en: 'How does your team handle this?',
    he: 'איך זה עובד בצוות שלכם?',
  },
  {
    match: /\b(?:shipped|launch\w*|released?|built|building)\b|השקנו|שחררנו|בנינו/i,
    en: 'What would you want to see next?',
    he: 'מה הייתם רוצים לראות בהמשך?',
  },
]

export function pickQuestion(draft: string): string {
  const language = isHebrew(draft) ? 'he' : 'en'
  const rule = QUESTIONS.find(({ match }) => match.test(draft))
  if (rule) return rule[language]
  return language === 'he' ? 'מה הייתם מוסיפים?' : 'What would you add?'
}

function render(blocks: Blocks, network: NetworkId): string {
  const marker = network === 'reddit' ? '- ' : '• '
  let text = ''
  let previous: Sentence | null = null
  for (const sentence of blocks.lead ? [blocks.lead, ...blocks.body] : blocks.body) {
    const line = sentence.bullet ? marker + sentence.text : sentence.text
    if (!previous) {
      text = line
    } else if (sentence.bullet && previous.bullet) {
      text += `\n${line}`
    } else if (
      sentence.bullet !== previous.bullet ||
      sentence.paragraph !== previous.paragraph ||
      (blocks.isolateLead && previous === blocks.lead)
    ) {
      text += `\n\n${line}`
    } else {
      text += ` ${line}`
    }
    previous = sentence
  }
  return [text, blocks.question, blocks.hashtags].filter(Boolean).join('\n\n')
}

/** Drops hashtags, then sentences from the end, then words, until the network accepts the text. */
function fit(input: Blocks, network: NetworkId): { text: string; trimmed: boolean } {
  const full = render(input, network)
  if (fitsNetwork(network, full)) return { text: full, trimmed: false }

  let blocks: Blocks = { ...input, hashtags: '' }
  const ok = (candidate: Blocks) => fitsNetwork(network, render(candidate, network))
  const withLead = (text: string): Blocks => ({ ...blocks, lead: { ...blocks.lead!, text } })

  if (blocks.lead && blocks.minBody > 0 && blocks.lead.text.length > 120) {
    blocks = withLead(truncate(blocks.lead.text, (text) => text.length <= 120))
  } else if (blocks.lead && network === 'reddit') {
    blocks = withLead(truncate(blocks.lead.text, (text) => text.length <= 300))
  }

  const { body, minBody } = blocks
  if (!ok(blocks)) {
    const extra = largestFitting(Math.max(0, body.length - minBody), (n) =>
      ok({ ...blocks, body: body.slice(0, minBody + n) }),
    )
    blocks = { ...blocks, body: body.slice(0, minBody + extra) }
  }
  if (!ok(blocks) && blocks.body.length > 0) {
    const last = blocks.body[blocks.body.length - 1]
    const withLast = (text: string): Blocks => ({
      ...blocks,
      body: [...blocks.body.slice(0, -1), { ...last, text }],
    })
    blocks = withLast(truncate(last.text, (text) => ok(withLast(text))))
  }
  if (!ok(blocks) && blocks.lead) {
    blocks = withLead(truncate(blocks.lead.text, (text) => ok(withLead(text))))
  }
  return { text: render(blocks, network), trimmed: true }
}

type Rule = (draft: ParsedDraft, source: string) => { blocks: Blocks; note: string }

function base({ sentences, hashtags }: ParsedDraft): Blocks {
  return {
    lead: sentences[0] ?? null,
    isolateLead: false,
    body: sentences.slice(1),
    minBody: 0,
    question: '',
    hashtags,
  }
}

const hookFirst: Rule = (draft) => {
  const { sentences } = draft
  let best = 0
  sentences.forEach((sentence, index) => {
    if (hookScore(sentence.text) > hookScore(sentences[best].text)) best = index
  })
  const lead = { ...sentences[best], bullet: false }
  const body = sentences.filter((_, index) => index !== best)
  let note = `Moved sentence ${best + 1} to the top because ${hookReason(lead.text)}.`
  if (sentences.length === 1) note = 'One sentence, so it is already the hook.'
  else if (best === 0) note = 'Your first sentence was already the strongest hook. It now stands alone.'
  return { blocks: { ...base(draft), lead, body, isolateLead: true }, note }
}

const shorter: Rule = (draft) => {
  const cleaned = draft.sentences.map((sentence) => ({ sentence, ...stripFillers(sentence.text) }))
  const usable = cleaned.filter((item) => countWords(item.text) > 0)
  const items = usable.length > 0 ? usable : cleaned
  const length = (text: string) => text.length + 1
  const budget = 0.65 * draft.sentences.reduce((sum, sentence) => sum + length(sentence.text), 0)

  const kept = new Set([0])
  let used = length(items[0].text)
  const ranked = items
    .map((item, index) => ({
      index,
      length: length(item.text),
      score: hookScore(item.text) + (/https?:\/\//.test(item.text) ? 3 : 0),
    }))
    .slice(1)
    .sort((a, b) => b.score - a.score || a.index - b.index)
  for (const item of ranked) {
    if (used + item.length > budget) continue
    kept.add(item.index)
    used += item.length
  }

  const sentences = items
    .filter((_, index) => kept.has(index))
    .map(({ sentence, text }) => ({ ...sentence, text }))
  const removedWords = cleaned.reduce((sum, item) => sum + item.removed, 0)
  const removedSentences = draft.sentences.length - sentences.length
  const cuts = [
    removedSentences > 0 && `${removedSentences} ${removedSentences === 1 ? 'sentence' : 'sentences'}`,
    removedWords > 0 && `${removedWords} filler ${removedWords === 1 ? 'phrase' : 'phrases'}`,
  ].filter(Boolean)
  return {
    blocks: base({ ...draft, sentences }),
    note: cuts.length > 0 ? `Cut ${cuts.join(' and ')}.` : 'No filler or spare sentences to cut.',
  }
}

const questionEnding: Rule = (draft, source) => {
  const { sentences } = draft
  const last = sentences[sentences.length - 1]
  if (/\?["'”’)]*$/.test(last.text)) {
    if (sentences.length === 1) {
      return { blocks: base(draft), note: 'Your draft is already a question.' }
    }
    return {
      blocks: { ...base({ ...draft, sentences: sentences.slice(0, -1) }), question: last.text },
      note: 'Your draft already ended on a question. It now has its own line.',
    }
  }
  return {
    blocks: { ...base(draft), question: pickQuestion(source) },
    note: 'Added a closing question chosen from keywords in the draft.',
  }
}

function asBullet(text: string): string {
  return capitalize(text.replace(/^(?:and|also|plus|so|then),?\s+/i, '').replace(/(?<!\.)\.$/, ''))
}

const listFormat: Rule = (draft) => {
  let [lead, ...rest] = draft.sentences
  let items = rest.map((sentence) => sentence.text)
  if (items.length < 2) {
    const enumeration = draft.sentences
      .map((sentence) => sentence.text.match(/^(.+:)\s+(.+)$/))
      .find((match) => match && match[2].split(',').length > 1)
    if (enumeration) {
      const parts = enumeration[2].split(/,\s*(?:and\s+)?|\s+and\s+/).filter(Boolean)
      const isLead = enumeration[0] === lead.text
      items = isLead ? [...parts, ...items] : parts
      const leadText = isLead ? enumeration[1] : `${lead.text} ${enumeration[1]}`
      lead = { ...lead, text: leadText }
    }
  }
  if (items.length === 0) {
    return { blocks: base(draft), note: 'A list needs at least two sentences, so this is unchanged.' }
  }
  return {
    blocks: {
      ...base(draft),
      lead: { ...lead, bullet: false },
      body: items.map((text) => ({ text: asBullet(text), paragraph: 1, bullet: true })),
      minBody: 1,
    },
    note: 'Kept the opening line and turned the rest into bullets.',
  }
}

const RULES: [VariationId, Rule][] = [
  ['hook', hookFirst],
  ['short', shorter],
  ['question', questionEnding],
  ['list', listFormat],
]

export function generateVariations(source: string, network: NetworkId): Variation[] {
  const draft = parseDraft(source)
  if (draft.sentences.length === 0) return []
  return RULES.map(([id, rule]) => {
    const { blocks, note } = rule(draft, source)
    return { id, ...VARIATION_META[id], note, ...fit(blocks, network) }
  })
}

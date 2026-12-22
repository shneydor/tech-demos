/**
 * Everything here copies or re-inflects words the writer typed. When a rule is
 * unsure it returns nothing, and the template keeps its [placeholder].
 */

export const FACT_KEYS = [
  'topic',
  'shortTopic',
  'action',
  'doing',
  'did',
  'claim',
  'lesson',
  'problem',
  'cost',
  'from',
  'to',
  'years',
  'months',
  'earned',
  'duration',
  'built',
  'outcomeAction',
  'outcomeDoing',
  'outcomeNoun',
  'group',
  'groups',
] as const

export type FactKey = (typeof FACT_KEYS)[number]
export type Facts = Partial<Record<FactKey, string>>

// base form, then any irregular past forms. Regular pasts are derived.
const VERBS: [string, ...string[]][] = [
  ['add'], ['adopt'], ['apply'], ['ask'], ['automate'], ['begin', 'began'], ['break', 'broke'],
  ['bring', 'brought'], ['build', 'built'], ['buy', 'bought'], ['change'], ['choose', 'chose'],
  ['close'], ['consolidate'], ['convert'], ['create'], ['cut', 'cut'], ['decide'], ['delete'],
  ['deploy'], ['design'], ['double'], ['drop'], ['evaluate'], ['explore'], ['fail'], ['find', 'found'],
  ['fix'], ['give', 'gave'], ['go', 'went'], ['grow', 'grew'], ['halve'], ['hire'], ['implement'],
  ['improve'], ['increase'], ['integrate'], ['interview'], ['introduce'], ['invest'], ['keep', 'kept'],
  ['kill'], ['launch'], ['lead', 'led'], ['learn', 'learnt'], ['lose', 'lost'], ['make', 'made'],
  ['manage'], ['measure'], ['merge'], ['migrate'], ['miss'], ['move'], ['onboard'], ['open'],
  ['pilot'], ['plan'], ['prevent'], ['put', 'put'], ['rebuild', 'rebuilt'], ['reduce'], ['refactor'],
  ['release'], ['remove'], ['reorganize'], ['replace'], ['review'], ['rewrite', 'rewrote'],
  ['roll', 'rolled'], ['run', 'ran'], ['save'], ['scale'], ['set', 'set'], ['ship'], ['shut', 'shut'],
  ['simplify'], ['spend', 'spent'], ['split', 'split'], ['start'], ['stop'], ['struggle'], ['switch'],
  ['take', 'took'], ['teach', 'taught'], ['test'], ['train'], ['triple'], ['try'], ['turn'],
  ['upgrade'], ['use'], ['wait'], ['want'], ['waste'], ['work'], ['write', 'wrote'],
]

const DOUBLED = new Set(['begin', 'cut', 'drop', 'plan', 'put', 'run', 'set', 'ship', 'shut', 'split', 'stop'])

function doubled(base: string): string {
  return DOUBLED.has(base) ? base + base.at(-1) : base
}

export function gerund(base: string): string {
  if (DOUBLED.has(base)) return `${doubled(base)}ing`
  if (base.endsWith('e') && !base.endsWith('ee')) return `${base.slice(0, -1)}ing`
  return `${base}ing`
}

function regularPast(base: string): string {
  if (base.endsWith('e')) return `${base}d`
  if (/[^aeiou]y$/.test(base)) return `${base.slice(0, -1)}ied`
  return `${doubled(base)}ed`
}

type Tense = 'base' | 'past' | 'ing'
const FORMS = new Map<string, { base: string; tense: Tense }>()
for (const [base, ...irregular] of VERBS) {
  for (const past of irregular.length > 0 ? irregular : [regularPast(base)]) {
    FORMS.set(past, { base, tense: 'past' })
  }
  if (base === 'learn') FORMS.set('learned', { base, tense: 'past' })
  FORMS.set(gerund(base), { base, tense: 'ing' })
  FORMS.set(base, { base, tense: 'base' })
}

// Without a subject, "review" or "plan" is more likely a noun, so only these open a phrase.
const CLEAR_IMPERATIVES = new Set([
  'adopt', 'automate', 'build', 'choose', 'create', 'hire', 'implement', 'improve', 'introduce',
  'migrate', 'reduce', 'remove', 'replace', 'rewrite', 'simplify', 'stop', 'try', 'use', 'write',
])
const MOTION = new Set(['move', 'migrate', 'switch', 'go', 'convert', 'change'])
const TAKES_ACTION = new Set(['start', 'begin', 'keep', 'decide', 'try', 'want', 'plan', 'learn', 'manage'])
const BUILDING = new Set(['build', 'rebuild', 'create', 'launch', 'ship'])
const NEGATIVE = new Set(['lose', 'waste', 'fail', 'break', 'struggle', 'miss', 'spend', 'wait'])

const PROPER = new Set(
  `Amazon Android Anthropic Azure Bun Claude Copilot Cursor Datadog Docker English Figma Gemini
   Google Hebrew Israel Java Jenkins Jira Kafka Kotlin Kubernetes Linear Linux Microsoft Mongo
   Notion Postgres Python React Redis Ruby Rust Salesforce Sentry Slack Snowflake Swift Terraform
   Vite Windows Zoom Monday Tuesday Wednesday Thursday Friday January February March April May June
   July August September October November December`.split(/\s+/),
)

export function lowerFirst(text: string): string {
  const [first = ''] = text.split(/\s/, 1)
  if (!/^[A-Z][a-z'’-]*$/.test(first)) return text
  if (first === 'I' || /^I['’]/.test(first) || PROPER.has(first)) return text
  return first.charAt(0).toLowerCase() + text.slice(1)
}

function tidy(text: string): string {
  return text.trim().replace(/[\s.,;:!?]+$/, '')
}

function wordCount(text: string): number {
  return text.split(/\s+/).filter(Boolean).length
}

const PRONOUN = "(?:i|we|it|they|you|he|she|this|that|there|our team|my team)(?:['’](?:ve|d|re|m|s|ll))?"

/** Keep the first clause: "AI agents in code review and learned a lot" loses "and learned a lot". */
function firstClause(text: string): string {
  let end = text.length
  const consider = (index: number) => {
    if (index >= 0 && index < end) end = index
  }
  consider(text.search(/[,;:!?—]|\.(?=\s|$)|\s-{1,2}\s/))
  consider(text.search(/\s(?:but|so|because|which|until|then|after|before|while|when|since|although|though)\s/i))
  for (const match of text.matchAll(/\sand\s+(\S+)/gi)) {
    const next = match[1].toLowerCase()
    const isVerb = FORMS.has(next) && FORMS.get(next)?.tense !== 'ing'
    if (isVerb || new RegExp(`^${PRONOUN}$`, 'i').test(next)) consider(match.index)
  }
  return tidy(text.slice(0, end))
}

const VAGUE = /^(?:it|this|that|them|these|those|a lot|lots|so much|much|many things|something|things|everything|nothing|stuff|everyone|everybody|nobody|someone|people)$/i
const NUMBER_WORD = '(?:\\d+|two|three|four|five|six|seven|eight|nine|ten|twelve|fifteen|twenty)'
const AMOUNT_FIRST = new RegExp(`^(?:[$€£~]|(?:about |over |nearly )?${NUMBER_WORD}\\s+(?:minutes?|hours?|days?|weeks?|months?|years?)\\b)`, 'i')
const WHEN = new RegExp(
  `\\s(?:(?:for|over|in)\\s+(?:the\\s+(?:last|past)\\s+)?(?:${NUMBER_WORD}\\s+)?(?:days|weeks|months|years|ages)|(?:last|this)\\s+(?:week|month|quarter|year|sprint)|yesterday|today)$`,
  'i',
)

function asTopic(object: string, base?: string): string | undefined {
  let topic = object
  if (base && MOTION.has(base)) topic = topic.replace(/\s(?:from|to|onto|into|over to)\s.*$/i, '')
  topic = topic.replace(/^(?:on|with|in|at|for|into|about|through|to|out|up)\s+(?:about\s+)?/i, '')
  topic = tidy(topic).replace(WHEN, '').replace(/^(?:most|many|some|all)\s+/i, '')
  if (!topic || /[[\]]/.test(topic) || /^from\s/i.test(topic)) return undefined
  if (VAGUE.test(topic) || AMOUNT_FIRST.test(topic)) return undefined
  return wordCount(topic) <= 9 ? topic : undefined
}

function setTopic(facts: Facts, topic: string | undefined): void {
  if (!topic) return
  facts.topic = topic
  // A bare noun can sit after "this common" or "years of"; "our builds" and "a team" cannot.
  const bare = !/^(?:(?:a|an|the|our|my|your|their|his|her|its|every|each)|\w+ing)\s/i.test(topic)
  if (bare && wordCount(topic) <= 3 && !/\s(?:in|of|for|with|to|at|on)\s/i.test(topic)) facts.shortTopic = topic
}

/** Read a phrase that starts with a verb, e.g. "tried AI agents in code review". */
function readVerbPhrase(phrase: string, options: { negated?: boolean } = {}): Facts | undefined {
  const [first = '', ...others] = phrase.split(/\s+/)
  const form = FORMS.get(first.toLowerCase())
  if (!form) return undefined
  const object = others.join(' ')
  const plainObject = object.replace(WHEN, '')
  const facts: Facts = {}

  if (form.base === 'learn') {
    const about = object.match(/\b(?:about|from)\s+(.+)$/i)
    const inner = /^to\s/i.test(object) ? readVerbPhrase(object.slice(3)) : undefined
    if (inner) return inner
    if (about) return readNounPhrase(about[1])
    return facts
  }

  if (TAKES_ACTION.has(form.base)) {
    const next = object.replace(/^to\s+/i, '')
    const nextForm = FORMS.get(next.split(/\s/, 1)[0]?.toLowerCase() ?? '')
    const linked = next !== object ? nextForm?.tense === 'base' : nextForm?.tense === 'ing'
    if (linked) {
      const inner = readVerbPhrase(next, options)
      if (inner) {
        if (!options.negated && form.tense === 'past') inner.did = phrase
        return inner
      }
    }
  }

  setTopic(facts, asTopic(object, form.base))
  if (form.base === 'struggle' || form.base === 'fail') {
    if (facts.topic && /^(?:with|at)\s/i.test(object)) facts.problem = facts.topic
  }
  if (options.negated || !object || /[[\]]/.test(object) || wordCount(object) > 12) return facts
  if (VAGUE.test(object)) return facts
  facts.action = `${form.base} ${plainObject}`
  facts.doing = `${gerund(form.base)} ${plainObject}`
  if (form.tense === 'past') facts.did = `${first.toLowerCase()} ${object}`
  if (BUILDING.has(form.base) && facts.topic) facts.built = facts.topic
  // "How I approach onboarding a senior engineer", not "how I approach a senior engineer".
  if (/^(?:a|an)\s/i.test(facts.topic ?? '')) facts.topic = facts.doing
  return facts
}

function readNounPhrase(phrase: string): Facts {
  const text = lowerFirst(tidy(phrase))
  const form = FORMS.get(text.split(/\s/, 1)[0].toLowerCase())
  const facts: Facts = {}
  if (form?.tense === 'ing') {
    const inner = readVerbPhrase(text)
    if (inner?.doing) {
      facts.action = inner.action
      facts.doing = inner.doing
    }
  }
  setTopic(facts, asTopic(text))
  return facts
}

const FINITE =
  /\s(?:is|are|was|were|isn['’]t|aren['’]t|wasn['’]t|should|shouldn['’]t|will|won['’]t|can|can['’]t|cannot|must|needs?|does|doesn['’]t|don['’]t|beats?|matters?|fails?|works?)(?=\s|$)/i
const OPINION = /^(?:i|we)\s+(?:really\s+|still\s+|firmly\s+)?(?:think|believe|bet|suspect)\s+(?:that\s+)?/i
const TENURE = new RegExp(`^after\\s+(?:${NUMBER_WORD}|\\S+)\\+?\\s+(?:years|months)\\s+(?:of|in|on)\\s+(.+)$`, 'i')
const LABEL = /^(?:my take|hot take|unpopular opinion|opinion|draft|topic|hook)\s*:\s*/i
const SUBJECT = /^(?:i|we|our team|my team|the team|our company)(?:['’](?:ve|d))?\s+/i
const HELPERS = /^(?:(?:have|had|has|just|recently|finally|also|already|once|first|then|quietly|been|did|actually|really)\s+)+/i
const NEGATION = /^(?:didn['’]t|did not|don['’]t|do not|never|can['’]t|cannot|couldn['’]t|won['’]t|haven['’]t|have not|have never|had never|hadn['’]t)\s+(?:(?:ever|yet|really|actually)\s+)*/i
const MODAL = /^(?:should|must|need to|have to|ought to|will|can)\s+/i
const POSSESSION = /^(?:had|have|got|saw|faced|hit)\s+/i
const QUESTION =
  /^(?:how to|why|(?:how|when|should|can|could|do|does|did|is it worth|what happens when|what happened when)(?:\s+(?:do|does|should|can|could|to|would|did))?(?:\s+(?:you|we|i|teams|people))?)\s+/i

function readSentence(raw: string): Facts {
  const sentence = raw.replace(LABEL, '')
  const isQuestion = /\?\s*$/.test(sentence)
  const opinion = sentence.match(OPINION)
  const body = opinion ? sentence.slice(opinion[0].length) : sentence

  const tenure = body.match(TENURE)
  if (tenure) return readNounPhrase(firstClause(tenure[1].replace(/\s(?:i|we)\s.*$/i, '')))

  if (!opinion && SUBJECT.test(body)) {
    let rest = body.replace(SUBJECT, '')
    const negation = rest.match(NEGATION)
    if (negation) return readVerbPhrase(firstClause(rest.slice(negation[0].length)), { negated: true }) ?? {}
    const modal = rest.match(MODAL)
    if (modal) {
      const plain = rest.slice(modal[0].length)
      const negated = /^(?:not|never)\s/i.test(plain)
      const facts = readVerbPhrase(firstClause(plain.replace(/^(?:not|never)\s+/i, '')), { negated }) ?? {}
      return isQuestion ? facts : withClaim(facts, body)
    }
    const afterHelpers = rest.replace(HELPERS, '')
    const action = readVerbPhrase(firstClause(afterHelpers))
    if (action) return action
    if (POSSESSION.test(rest)) rest = rest.replace(POSSESSION, '')
    else return {}
    return readNounPhrase(firstClause(rest))
  }

  if (isQuestion || QUESTION.test(body)) {
    const rest = body.replace(QUESTION, '')
    const clause = firstClause(rest)
    return readVerbPhrase(clause) ?? readSubject(clause)
  }

  const [first = ''] = body.split(/\s/, 1)
  if (CLEAR_IMPERATIVES.has(first.toLowerCase())) {
    const action = readVerbPhrase(firstClause(body))
    if (action) return action
  }
  const facts = readSubject(firstClause(body))
  return opinion || FINITE.test(body) ? withClaim(facts, body) : facts
}

/** The part before the main verb: "AI code review is overrated" is about "AI code review". */
function readSubject(clause: string): Facts {
  const finite = clause.search(FINITE)
  const subject = finite > 0 ? clause.slice(0, finite) : clause
  if (/^(?:there|it|this|that|they|you|he|she|i|we)\b/i.test(subject)) return {}
  return readNounPhrase(subject)
}

function withClaim(facts: Facts, sentence: string): Facts {
  const claim = lowerFirst(tidy(sentence))
  if (/^(?:it|this|that|they|he|she|there)\b/i.test(claim)) return facts
  return wordCount(claim) <= 25 && !/[[\]]/.test(claim) ? { ...facts, claim } : facts
}

const HEDGE = '(?:(?:about|around|roughly|nearly|almost|approximately|over|more than)\\s+|~)?'

/** Figures, costs and lessons that can sit anywhere in the draft or the detail. */
function readEvidence(text: string): Facts {
  const facts: Facts = {}
  const pair = text.match(
    /\bfrom\s+(.+?)\s+to\s+(.+?)(?=[,;!?]|\.(?:\s|$)|$|\s(?:in|and|after|within|over|by|but|because|so)\s)/i,
  )
  if (pair) {
    const lead = text.slice(0, pair.index).toLowerCase().split(/\s+/)
    const moves = lead.some((word) => MOTION.has(FORMS.get(word)?.base ?? ''))
    if (/\d/.test(pair[1] + pair[2]) || moves) {
      facts.from = tidy(pair[1])
      facts.to = tidy(pair[2])
    }
  }
  const cost =
    text.match(
      /\bcost(?:s|ing)?\s+(?:us|me|the team|the company)\s+(.+?)(?=[,;!?]|\.(?:\s|$)|$|\s(?:and|but|because|before|when)\s)/i,
    ) ?? text.match(new RegExp(`\\b(?:wasted|lost)\\s+(${HEDGE}[$€£]?(?:\\d[\\w.,]*|${NUMBER_WORD})(?:\\s+[a-z]+)?)`, 'i'))
  if (cost) facts.cost = tidy(cost[1])

  const lesson = text.match(
    /\b(?:learned|learnt|realized|realised|discovered|found|found out|taught us|taught me)\s+that\s+(.+?)(?=[!?]|\.(?:\s|$)|$)/i,
  ) ?? text.match(/\blesson(?: learned)?:\s*(.+?)(?=[!?]|\.(?:\s|$)|$)/i)
  if (lesson) facts.lesson = `that ${lowerFirst(tidy(lesson[1]))}`

  const problem = text.match(/\b(?:problems?|trouble|issues?) with\s+(.+)$/i)
  if (problem) facts.problem = firstClause(problem[1]) || undefined

  const span = (unit: string) =>
    text.match(new RegExp(`\\b(?:after|for|over|spent|took)\\s+(${NUMBER_WORD})\\s+${unit}\\b`, 'i'))?.[1]
  const years = span('years')
  const months = span('months')
  if (years && years !== '1') facts.years = years
  if (months && months !== '1') facts.months = months

  const earned = text.match(/\b(?:made|earned|billed)\s+((?:about |~)?[$€£]\d[\d.,]*\s?(?:k|m|million|thousand)?)\b/i)
  if (earned) {
    facts.earned = tidy(earned[1])
    const duration = text.match(new RegExp(`\\bin\\s+(${NUMBER_WORD}\\s+(?:days|weeks|months|years))\\b`, 'i'))
    if (duration) facts.duration = duration[1]
  }
  return facts
}

function readOutcome(detail: string): Facts {
  const text = tidy(detail.replace(SUBJECT, '').replace(/^(?:it|this|that)\s+/i, '').replace(HELPERS, ''))
  const [first = '', ...others] = text.split(/\s+/)
  const form = FORMS.get(first.toLowerCase())
  const rest = others.join(' ')
  if (/[.!?]\s/.test(text) || wordCount(text) > 14) return {}
  const pastLater = others.some((word) => FORMS.get(word.toLowerCase())?.tense === 'past')
  // "Review time dropped" opens with a noun that only looks like a verb.
  if (form?.tense === 'base' && (pastLater || FINITE.test(text))) return {}
  if (form && rest && form.tense !== 'ing') {
    const facts: Facts = { outcomeDoing: `${gerund(form.base)} ${rest}` }
    if (!NEGATIVE.has(form.base)) facts.outcomeAction = `${form.base} ${rest}`
    return facts
  }
  return !pastLater && !FINITE.test(text) && wordCount(text) <= 8 ? { outcomeNoun: lowerFirst(text) } : {}
}

function firstSentence(text: string): string {
  const flat = text.replace(/\s+/g, ' ').trim()
  return flat.match(/^.+?[.!?](?=\s|$)/)?.[0] ?? flat
}

function dropEmpty(facts: Facts): Facts {
  return Object.fromEntries(Object.entries(facts).filter(([, value]) => value)) as Facts
}

export function readDraftFacts(draft: string): Facts {
  return dropEmpty({ ...readSentence(firstSentence(draft)), ...readEvidence(draft.replace(/\s+/g, ' ')) })
}

export function readDetailFacts(detail: string): Facts {
  const text = detail.replace(/\s+/g, ' ').trim()
  if (!text) return {}
  return dropEmpty({ ...readOutcome(text), ...readEvidence(text) })
}

/** Turn one already-filled template value back into facts, given what that slot holds. */
export function readSlotValue(key: FactKey | undefined, value: string): Facts {
  switch (key) {
    case undefined:
      return /^[$€£~\d]/.test(value) ? {} : dropEmpty(readNounPhrase(value))
    case 'topic':
    case 'shortTopic':
    case 'doing':
    case 'built':
      return dropEmpty(readNounPhrase(value))
    case 'action':
    case 'did':
      return dropEmpty(readVerbPhrase(value) ?? {})
    default:
      return { [key]: value }
  }
}

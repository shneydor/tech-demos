/**
 * Scoring rules taken from wespreadjam/openaeo (main):
 * - skills/openaeo/scripts/score_answers.py
 * - skills/openaeo/references/scoring.md
 * - knowledge/method/scoring.md (citation visibility and headline gates)
 *
 * The script finds names. Recommended lists are filled by hand, as the skill
 * requires, because a name match cannot tell a recommendation from a warning.
 */

export type Competitor = {
  domain: string
  aliases: string[]
}

export type Confusion = {
  name: string
  domain: string
  terms: string[]
}

export type BrandInput = {
  brand: string
  aliases: string[]
  domain: string
  competitors: Record<string, Competitor>
  notConfusedWith: Confusion[]
}

export type PromptRow = {
  id: string
  prompt: string
  type: string
  words: string
}

export type AnswerInput = {
  engine: string
  id: string
  text: string
  /** Brands this answer presents as a good choice, in the order given. */
  recommended: string[]
  /** Step 4 hand label: the answer states a fact that contradicts the brand's own page. */
  wrongClaim: boolean
}

export type LossLabel =
  | 'open ground'
  | 'not in the running'
  | 'cited, not picked'
  | 'named, not picked'
  | 'wrong facts'

/** Order of the loss-label table in references/scoring.md. Used only to break ranking ties. */
export const LOSS_LABELS: LossLabel[] = [
  'open ground',
  'not in the running',
  'cited, not picked',
  'named, not picked',
  'wrong facts',
]

const URL_RE = /https?:\/\/[^\s)\]>"'<]+/g
const LABEL_RE =
  /[(\[]\s*((?:www\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,})(?:\/[^\s)\]]*)?\s*[)\]]/gi
const SENTENCE_END = /(?<=[.!?])\s+|\n/g

export type ScoredAnswer = {
  engine: string
  id: string
  prompt: string
  type: string
  words: string
  text: string
  namedInOrder: string[]
  brandNamed: boolean
  brandPositionAmongNamed: number | null
  ownSiteCited: boolean
  citedDomains: string[]
  citedUrls: string[]
  sourceDomainsInOrder: string[]
  ownSourcePosition: number | null
  searched: boolean
  mentionsSkipped: string[]
  namesNoTrackedBrand: boolean
  recommended: string[]
  recommendedMatched: string[]
  /** Script label once the recommended list is filled. */
  scriptLabel: 'recommended' | 'mentioned' | 'not_named'
  loss: LossLabel | null
  wrongClaim: boolean
  recommendedPosition: string | null
  visibilityContribution: number
  visibilityHundredths: number
}

export type ScoreSummary = {
  discoveryAnswers: number
  brandNamed: string
  ownSiteCited: string
  namedFirst: string
  brandRecommended: string
  brandRecommendedFirst: string
  brandPositionsWhenRecommended: string[]
  shareOfVoice: Record<string, string>
  byEngine: Record<string, Bucket>
  byType: Record<string, Bucket>
  byWords: Record<string, Bucket>
  visibilityScore: number
  headline: HeadlineGate
}

export type Bucket = {
  named: string
  ownSiteCited: string
  recommended: string
  answers: number
}

export type HeadlineGate = {
  eligibleAnswers: number
  citingAnswers: number
  citationShare: number
  enginesCiting: number
  passes: boolean
  reasons: string[]
}

export type ScoredAudit = {
  brand: string
  prompts: PromptRow[]
  answers: ScoredAnswer[]
  summary: ScoreSummary
  unmatchedRecommended: Record<string, number>
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function namePattern(name: string): RegExp {
  return new RegExp(`(?<![\\w.-])${escapeRegExp(name)}(?![\\w-])`, 'gi')
}

export function hostOf(value: string): string {
  const trimmed = (value || '').trim()
  if (!trimmed) return ''
  const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed.replace(/^\/+/, '')}`
  return domainOf(withScheme)
}

function domainOf(url: string): string {
  try {
    const hostname = new URL(url).hostname.toLowerCase()
    return hostname.startsWith('www.') ? hostname.slice(4) : hostname
  } catch {
    return ''
  }
}

function ownedBy(domain: string, owner: string): boolean {
  return Boolean(owner) && (domain === owner || domain.endsWith(`.${owner}`))
}

function sentenceAt(text: string, pos: number): string {
  let start = 0
  for (const match of text.matchAll(SENTENCE_END)) {
    const at = match.index ?? 0
    const end = at + match[0].length
    if (end <= pos) start = end
    else if (at >= pos) return text.slice(start, at)
  }
  return text.slice(start)
}

function blank(text: string, pattern: RegExp): string {
  pattern.lastIndex = 0
  return text.replace(pattern, (chunk) => ' '.repeat(chunk.length))
}

function allMatches(text: string, pattern: RegExp): RegExpExecArray[] {
  pattern.lastIndex = 0
  return [...text.matchAll(pattern)]
}

/** Python's format(x, ".1f"): round half to even. */
export function pythonOneDecimal(value: number): string {
  const sign = value < 0 ? -1 : 1
  const scaled = Math.abs(value) * 10
  const floor = Math.floor(scaled)
  const diff = scaled - floor
  let rounded = floor
  if (diff > 0.5 + 1e-10) rounded = floor + 1
  else if (Math.abs(diff - 0.5) <= 1e-10) rounded = floor % 2 === 0 ? floor : floor + 1
  return `${sign < 0 ? '-' : ''}${(rounded / 10).toFixed(1)}`
}

export function sharePercent(count: number, total: number): string {
  if (total === 0) return '0.0%'
  return `${pythonOneDecimal((100 * count) / total)}%`
}

export function rate(hits: number, total: number): string {
  return `${hits}/${total}`
}

/**
 * rank_quality from knowledge/method/scoring.md:
 * 1.0 at position 1, minus 0.1 per position down to 0.1 at position 10, 0.05 below that.
 */
/** Hundredths of a rank-quality point, so 1.0, 0.9, and 0.05 stay exact. */
export function rankQualityHundredths(position: number): number {
  if (position < 1) return 0
  if (position <= 10) return 100 - 10 * (position - 1)
  return 5
}

export function rankQuality(position: number): number {
  return rankQualityHundredths(position) / 100
}

export function loadPrompts(markdown: string): PromptRow[] {
  const prompts: PromptRow[] = []
  for (const line of markdown.split('\n')) {
    const cells = line
      .trim()
      .replace(/^\|/, '')
      .replace(/\|$/, '')
      .split('|')
      .map((cell) => cell.trim())
    if (cells.length >= 2 && /^[pb]\d+$/.test(cells[0])) {
      prompts.push({
        id: cells[0],
        prompt: cells[1] ?? '',
        type: cells[2] ?? '',
        words: cells[3] ?? '',
      })
    }
  }
  return prompts
}

function confusableTerms(entries: Confusion[]): string[] {
  const terms: string[] = []
  for (const entry of entries) {
    terms.push(entry.name, entry.domain, ...entry.terms)
  }
  return terms.map((term) => term.trim().toLowerCase()).filter(Boolean)
}

type Tracked = { domain: string; aliases: string[] }

function trackedBrands(brand: BrandInput): Map<string, Tracked> {
  const tracked = new Map<string, Tracked>()
  tracked.set(brand.brand, { domain: hostOf(brand.domain), aliases: brand.aliases })
  for (const [name, competitor] of Object.entries(brand.competitors)) {
    tracked.set(name, { domain: hostOf(competitor.domain), aliases: competitor.aliases })
  }
  return tracked
}

export function lossFor(row: {
  type: string
  recommendedMatched: string[]
  brandNamed: boolean
  ownSiteCited: boolean
  wrongClaim: boolean
  brand: string
}): LossLabel | null {
  if (row.type === 'branded') return null
  if (row.recommendedMatched.includes(row.brand)) return null
  if (row.recommendedMatched.length === 0) return 'open ground'
  if (row.wrongClaim) return 'wrong facts'
  if (row.ownSiteCited) return 'cited, not picked'
  if (row.brandNamed) return 'named, not picked'
  return 'not in the running'
}

export type GateResult = {
  counted: boolean
  skippedSentences: string[]
}

/** The name matcher, for the on-page gate. Does not change an audit. */
export function gateBrandMention(text: string, brand: BrandInput): GateResult {
  const me = brand.brand
  const aliases = brand.aliases
  const notMe = confusableTerms(brand.notConfusedWith)
  const prose = blank(blank(text, URL_RE), LABEL_RE)
  const patterns = [namePattern(me), ...aliases.map(namePattern)]
  const skipped: string[] = []
  let counted = false
  for (const pattern of patterns) {
    for (const match of allMatches(prose, pattern)) {
      const sentence = sentenceAt(prose, match.index ?? 0)
      if (notMe.some((term) => sentence.toLowerCase().includes(term))) {
        skipped.push(sentence.trim().slice(0, 120))
        continue
      }
      counted = true
    }
  }
  return { counted, skippedSentences: skipped }
}

function sourceDomainsInOrder(text: string, prose: string): { urls: string[]; domains: string[] } {
  const urls: string[] = []
  const domains: string[] = []
  const seen = new Set<string>()
  const marks: { index: number; domain: string; url: string | null }[] = []

  for (const match of allMatches(text, URL_RE)) {
    const raw = match[0].replace(/[.,;:]+$/, '')
    const domain = domainOf(raw)
    if (domain) marks.push({ index: match.index ?? 0, domain, url: raw })
  }
  for (const match of allMatches(prose, LABEL_RE)) {
    const domain = hostOf(match[1] ?? '')
    if (domain) marks.push({ index: match.index ?? 0, domain, url: null })
  }
  marks.sort((a, b) => a.index - b.index)
  for (const mark of marks) {
    if (mark.url) urls.push(mark.url)
    if (!seen.has(mark.domain)) {
      seen.add(mark.domain)
      domains.push(mark.domain)
    }
  }
  return { urls, domains }
}

export function scoreAudit(
  brand: BrandInput,
  promptsMarkdown: string,
  answers: AnswerInput[],
): ScoredAudit {
  const prompts = loadPrompts(promptsMarkdown)
  const promptById = new Map(prompts.map((row) => [row.id, row]))
  const tracked = trackedBrands(brand)
  const patterns = new Map<string, RegExp[]>()
  const canonical = new Map<string, string>()
  for (const [name, value] of tracked) {
    patterns.set(name, [namePattern(name), ...value.aliases.map(namePattern)])
    for (const key of [name, ...value.aliases, value.domain].filter(Boolean)) {
      canonical.set(key.trim().toLowerCase(), name)
    }
  }
  const ownDomain = tracked.get(brand.brand)?.domain ?? ''
  const notMe = confusableTerms(brand.notConfusedWith)
  const unmatched = new Map<string, number>()

  const rows: ScoredAnswer[] = answers.map((answer) => {
    const text = answer.text
    const proseAfterUrls = blank(text, URL_RE)
    const labelHosts: string[] = []
    for (const match of allMatches(proseAfterUrls, LABEL_RE)) {
      if (match[1]) labelHosts.push(match[1])
    }
    const prose = blank(proseAfterUrls, LABEL_RE)
    const firsts = new Map<string, number>()
    const ignored: string[] = []
    for (const [name, pats] of patterns) {
      const hits: number[] = []
      for (const pattern of pats) {
        for (const match of allMatches(prose, pattern)) {
          const sentence = sentenceAt(prose, match.index ?? 0)
          if (name === brand.brand && notMe.some((term) => sentence.toLowerCase().includes(term))) {
            ignored.push(sentence.trim().slice(0, 120))
            continue
          }
          hits.push(match.index ?? 0)
        }
      }
      if (hits.length) firsts.set(name, Math.min(...hits))
    }
    const namedInOrder = [...firsts.entries()].sort((a, b) => a[1] - b[1]).map(([name]) => name)
    const urlList = allMatches(text, URL_RE).map((match) => match[0].replace(/[.,;:]+$/, ''))
    const urlDomains = urlList.map(domainOf).filter(Boolean)
    const labelDomains = labelHosts.map(hostOf).filter(Boolean)
    const citedDomains = [...new Set([...urlDomains, ...labelDomains])].sort()
    const ordered = sourceDomainsInOrder(text, proseAfterUrls)
    const meta = promptById.get(answer.id)
    const type = meta?.type || (answer.id.startsWith('b') ? 'branded' : '')
    const words = meta?.words ?? ''
    const matched: string[] = []
    for (const item of answer.recommended) {
      const canon = canonical.get(item.trim().toLowerCase())
      if (!canon) {
        unmatched.set(item, (unmatched.get(item) ?? 0) + 1)
        if (!matched.includes(item)) matched.push(item)
      } else if (!matched.includes(canon)) {
        matched.push(canon)
      }
    }
    const brandNamed = firsts.has(brand.brand)
    const ownSiteCited = citedDomains.some((domain) => ownedBy(domain, ownDomain))
    const ownSourcePosition = (() => {
      const index = ordered.domains.findIndex((domain) => ownedBy(domain, ownDomain))
      return index === -1 ? null : index + 1
    })()
    const scriptLabel: ScoredAnswer['scriptLabel'] = matched.includes(brand.brand)
      ? 'recommended'
      : brandNamed
        ? 'mentioned'
        : 'not_named'
    const recommendedPosition = matched.includes(brand.brand)
      ? `${matched.indexOf(brand.brand) + 1} of ${matched.length}`
      : null
    const visibilityHundredths =
      ownSourcePosition === null ? 0 : rankQualityHundredths(ownSourcePosition)
    const visibilityContribution = visibilityHundredths / 100
    const loss = lossFor({
      type,
      recommendedMatched: matched,
      brandNamed,
      ownSiteCited,
      wrongClaim: answer.wrongClaim,
      brand: brand.brand,
    })
    return {
      engine: answer.engine,
      id: answer.id,
      prompt: meta?.prompt ?? '',
      type,
      words,
      text,
      namedInOrder,
      brandNamed,
      brandPositionAmongNamed: brandNamed ? namedInOrder.indexOf(brand.brand) + 1 : null,
      ownSiteCited,
      citedDomains,
      citedUrls: [...new Set(urlList)].sort(),
      sourceDomainsInOrder: ordered.domains,
      ownSourcePosition,
      searched: urlList.length > 0 || labelHosts.length > 0,
      mentionsSkipped: ignored,
      namesNoTrackedBrand: namedInOrder.length === 0,
      recommended: answer.recommended,
      recommendedMatched: matched,
      scriptLabel,
      loss,
      wrongClaim: answer.wrongClaim,
      recommendedPosition,
      visibilityContribution,
      visibilityHundredths,
    }
  })

  rows.sort((a, b) => a.engine.localeCompare(b.engine) || a.id.localeCompare(b.id))
  const discovery = rows.filter((row) => row.type !== 'branded')
  const me = brand.brand

  function bucket(group: ScoredAnswer[]): Bucket {
    return {
      answers: group.length,
      named: rate(group.filter((row) => row.brandNamed).length, group.length),
      ownSiteCited: rate(group.filter((row) => row.ownSiteCited).length, group.length),
      recommended: rate(
        group.filter((row) => row.recommendedMatched.includes(me)).length,
        group.length,
      ),
    }
  }

  function split(field: 'engine' | 'type' | 'words'): Record<string, Bucket> {
    const groups = new Map<string, ScoredAnswer[]>()
    for (const row of discovery) {
      const key = row[field] || 'untagged'
      const list = groups.get(key) ?? []
      list.push(row)
      groups.set(key, list)
    }
    return Object.fromEntries(
      [...groups.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([key, list]) => [key, bucket(list)]),
    )
  }

  const voiceCounts = new Map<string, number>()
  const voiceSeen: string[] = []
  for (const row of discovery) {
    for (const name of row.recommendedMatched) {
      if (!voiceCounts.has(name)) voiceSeen.push(name)
      voiceCounts.set(name, (voiceCounts.get(name) ?? 0) + 1)
    }
  }
  const voiceTotal = [...voiceCounts.values()].reduce((sum, count) => sum + count, 0)
  const shareOfVoice = Object.fromEntries(
    voiceSeen
      .map((name) => [name, voiceCounts.get(name) ?? 0] as const)
      .sort((a, b) => b[1] - a[1])
      .map(([name, count]) => [name, sharePercent(count, voiceTotal)]),
  )

  const citing = discovery.filter((row) => row.ownSiteCited)
  const enginesCiting = new Set(citing.map((row) => row.engine)).size
  const citationShare = discovery.length ? citing.length / discovery.length : 0
  const reasons: string[] = []
  if (discovery.length < 30) reasons.push('fewer than 30 eligible answers')
  if (citing.length < 3) reasons.push('fewer than 3 answers cite the brand')
  if (citationShare < 0.03) reasons.push('citation share under 3%')
  if (enginesCiting < 2) reasons.push('cited on fewer than 2 engines')

  const visibilitySum = discovery.reduce((sum, row) => sum + row.visibilityHundredths, 0)
  const recommendedRows = discovery.filter((row) => row.recommendedMatched.includes(me))

  return {
    brand: me,
    prompts,
    answers: rows,
    unmatchedRecommended: Object.fromEntries(unmatched),
    summary: {
      discoveryAnswers: discovery.length,
      brandNamed: rate(discovery.filter((row) => row.brandNamed).length, discovery.length),
      ownSiteCited: rate(citing.length, discovery.length),
      namedFirst: rate(
        discovery.filter((row) => row.namedInOrder[0] === me).length,
        discovery.length,
      ),
      brandRecommended: rate(recommendedRows.length, discovery.length),
      brandRecommendedFirst: rate(
        discovery.filter((row) => row.recommendedMatched[0] === me).length,
        discovery.length,
      ),
      brandPositionsWhenRecommended: recommendedRows.map((row) => row.recommendedPosition ?? ''),
      shareOfVoice,
      byEngine: split('engine'),
      byType: split('type'),
      byWords: split('words'),
      visibilityScore: discovery.length ? visibilitySum / discovery.length : 0,
      headline: {
        eligibleAnswers: discovery.length,
        citingAnswers: citing.length,
        citationShare,
        enginesCiting,
        passes: reasons.length === 0,
        reasons,
      },
    },
  }
}

import {
  LOSS_LABELS,
  type AnswerInput,
  type BrandInput,
  type LossLabel,
  type PromptRow,
  type ScoredAnswer,
  type ScoredAudit,
  scoreAudit,
} from './score.ts'

export type Audience = { title: string; blurb: string }
export type Truth = { label: string; value: string; page: string }

export type Product = BrandInput & {
  id: string
  sells: string
  description: string
  buyers: string
  market: string
  devtool: boolean
  audiences: Audience[]
  truths: Truth[]
  promptsMarkdown: string
  answers: AnswerInput[]
  fixes: FixSpec[]
}

export type FixKind = 'new page' | 'page edit' | 'outreach' | 'correction'

export type FixSpec = {
  id: string
  title: string
  kind: FixKind
  label: LossLabel
  promptIds: string[]
  /**
   * all: every lost answer on promptIds.
   * label: only lost answers on promptIds whose loss label is spec.label.
   */
  match: 'all' | 'label'
  action: string
}

export type RankedFix = {
  rank: number
  id: string
  title: string
  kind: FixKind
  label: LossLabel
  promptIds: string[]
  buyingPrompts: number
  otherPrompts: number
  lostAnswers: number
  action: string
  evidence: string
  promptLine: string
  citedDomains: string[]
}

export type BuiltAudit = {
  product: Product
  scored: ScoredAudit
  fixes: RankedFix[]
  lossCounts: { label: LossLabel; count: number }[]
}

const BUYING = new Set(['alternatives', 'vs', 'price'])

const ENGINE_LABEL: Record<string, string> = {
  chatgpt: 'ChatGPT',
  perplexity: 'Perplexity',
}

export function engineLabel(engine: string): string {
  return ENGINE_LABEL[engine] ?? engine
}

export function ofCount(fraction: string): string {
  const [hits, total] = fraction.split('/')
  return `${hits} of ${total}`
}

function discoveryLosses(answers: ScoredAnswer[]): ScoredAnswer[] {
  return answers.filter((row) => row.type !== 'branded' && row.loss)
}

function matchedAnswers(spec: FixSpec, losses: ScoredAnswer[]): ScoredAnswer[] {
  return losses.filter((row) => {
    if (!spec.promptIds.includes(row.id)) return false
    if (spec.match === 'label') return row.loss === spec.label
    return true
  })
}

function promptLine(ids: string[], prompts: PromptRow[]): string {
  return ids
    .map((id) => {
      const row = prompts.find((prompt) => prompt.id === id)
      if (!row) return id
      const words = row.words ? `, ${row.words} words` : ''
      return `${id} (${row.type}${words})`
    })
    .join(' · ')
}

function countPhrase(rows: ScoredAnswer[], field: 'recommendedMatched'): string {
  const counts = new Map<string, number>()
  for (const row of rows) {
    for (const name of row[field]) {
      counts.set(name, (counts.get(name) ?? 0) + 1)
    }
  }
  if (counts.size === 0) return 'Those answers recommend no vendor.'
  const parts = [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([name, count]) => `${name} in ${count}`)
  return `Recommended names on the lost answers: ${parts.join(', ')}.`
}

function evidenceFor(
  brand: string,
  spec: FixSpec,
  answers: ScoredAnswer[],
  matched: ScoredAnswer[],
): { evidence: string; citedDomains: string[] } {
  const onPrompts = answers.filter(
    (row) => row.type !== 'branded' && spec.promptIds.includes(row.id),
  )
  const recommended = onPrompts.filter((row) => row.scriptLabel === 'recommended').length
  const idList = spec.promptIds.join(', ')
  const domains = new Set<string>()
  for (const row of matched) {
    for (const domain of row.citedDomains) domains.add(domain)
  }
  const cited = [...domains].sort()
  const where = matched.map((row) => `${engineLabel(row.engine)} ${row.id}`).join(', ')
  const labelCounts = new Map<string, number>()
  for (const row of matched) {
    if (!row.loss) continue
    labelCounts.set(row.loss, (labelCounts.get(row.loss) ?? 0) + 1)
  }
  const labelSentence =
    spec.match === 'label'
      ? `${matched.length} of ${onPrompts.length} ${matched.length === 1 ? 'is' : 'are'} labeled "${spec.label}".`
      : `Loss labels on those ${matched.length} answers: ${[...labelCounts.entries()]
          .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
          .map(([label, count]) => `${label} ${count}`)
          .join(', ')}.`
  const evidence = [
    `${brand} is recommended in ${recommended} of ${onPrompts.length} answers on ${idList}.`,
    labelSentence,
    countPhrase(matched, 'recommendedMatched'),
    where ? `Answers: ${where}.` : '',
    cited.length ? `Cited domains: ${cited.join(', ')}.` : 'Those answers cite no domain.',
    'One sample per prompt.',
  ]
    .filter(Boolean)
    .join(' ')
  return { evidence, citedDomains: cited }
}

export function rankFixes(product: Product, scored: ScoredAudit): RankedFix[] {
  const losses = discoveryLosses(scored.answers)
  const counts = new Map<LossLabel, number>()
  for (const label of LOSS_LABELS) counts.set(label, 0)
  for (const row of losses) {
    if (row.loss) counts.set(row.loss, (counts.get(row.loss) ?? 0) + 1)
  }
  const max = Math.max(...counts.values())
  const prompts = scored.prompts

  const decorated = product.fixes.map((spec) => {
    const metas = spec.promptIds.map((id) => prompts.find((row) => row.id === id))
    const buyingPrompts = metas.filter((row) => row && BUYING.has(row.type)).length
    const otherPrompts = metas.filter(
      (row) => row && row.type !== 'branded' && !BUYING.has(row.type),
    ).length
    const matched = matchedAnswers(spec, losses)
    const isMax = (counts.get(spec.label) ?? 0) === max && max > 0
    return { spec, buyingPrompts, otherPrompts, matched, isMax }
  })

  decorated.sort((a, b) => {
    if (b.buyingPrompts !== a.buyingPrompts) return b.buyingPrompts - a.buyingPrompts
    if (b.otherPrompts !== a.otherPrompts) return b.otherPrompts - a.otherPrompts
    if (Number(b.isMax) !== Number(a.isMax)) return Number(b.isMax) - Number(a.isMax)
    if (b.matched.length !== a.matched.length) return b.matched.length - a.matched.length
    const labelDelta = LOSS_LABELS.indexOf(a.spec.label) - LOSS_LABELS.indexOf(b.spec.label)
    if (labelDelta !== 0) return labelDelta
    return a.spec.promptIds[0].localeCompare(b.spec.promptIds[0])
  })

  return decorated.map((item, index) => {
    const { evidence, citedDomains } = evidenceFor(
      product.brand,
      item.spec,
      scored.answers,
      item.matched,
    )
    return {
      rank: index + 1,
      id: item.spec.id,
      title: item.spec.title,
      kind: item.spec.kind,
      label: item.spec.label,
      promptIds: item.spec.promptIds,
      buyingPrompts: item.buyingPrompts,
      otherPrompts: item.otherPrompts,
      lostAnswers: item.matched.length,
      action: item.spec.action,
      evidence,
      promptLine: promptLine(item.spec.promptIds, prompts),
      citedDomains,
    }
  })
}

export function lossCounts(scored: ScoredAudit): { label: LossLabel; count: number }[] {
  const counts = new Map<LossLabel, number>()
  for (const label of LOSS_LABELS) counts.set(label, 0)
  for (const row of discoveryLosses(scored.answers)) {
    if (row.loss) counts.set(row.loss, (counts.get(row.loss) ?? 0) + 1)
  }
  return LOSS_LABELS.map((label) => ({ label, count: counts.get(label) ?? 0 }))
}

export function buildAudit(product: Product): BuiltAudit {
  const scored = scoreAudit(product, product.promptsMarkdown, product.answers)
  return {
    product,
    scored,
    fixes: rankFixes(product, scored),
    lossCounts: lossCounts(scored),
  }
}

export function coveredLossKeys(product: Product, scored: ScoredAudit): string[] {
  const losses = discoveryLosses(scored.answers)
  const keys: string[] = []
  for (const spec of product.fixes) {
    for (const row of matchedAnswers(spec, losses)) keys.push(`${row.engine}/${row.id}`)
  }
  return keys
}

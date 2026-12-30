import { countWords, parseDraft, splitSentences } from './text.ts'

export interface AeoCheck {
  id: 'answer' | 'entities' | 'length'
  name: string
  score: number
  max: number
  detail: string
}

export interface AeoReport {
  score: number
  checks: AeoCheck[]
}

const WARM_UP =
  /^(?:for (?:a long time|years|a while)|so\b|well\b|today\b|i(?:'|’)?m (?:excited|thrilled|happy|proud)|i am (?:excited|thrilled|happy|proud)|we(?:'|’)?re (?:excited|thrilled|happy|proud)|in today(?:'|’)s|have you ever|let me|hey|hi\b)/i

export function findEntities(text: string): string[] {
  const found = new Map<string, string>()
  const add = (value: string) => {
    const key = value.toLowerCase()
    if (!found.has(key)) found.set(key, value)
  }
  for (const line of text.split('\n')) {
    for (const sentence of splitSentences(line)) {
      for (const match of sentence.matchAll(/@\w+|[$€£₪]?\d[\d,.]*\d?[%kKmM]?|\p{Lu}[\p{L}\p{N}&'’-]*(?:\s+\p{Lu}[\p{L}\p{N}&'’-]*)*/gu)) {
        const value = match[0].replace(/[,.]+$/, '')
        const isName = /^\p{Lu}/u.test(value)
        const hasInnerCapital = /\p{Lu}.*\p{Lu}|\p{Ll}\p{Lu}/u.test(value)
        if (/^I(?:['’]\w+)?$/.test(value)) continue
        if (isName && match.index === 0 && !hasInnerCapital) continue
        add(value)
      }
    }
  }
  return [...found.values()]
}

function checkAnswer(text: string): AeoCheck {
  const first = parseDraft(text).sentences[0]?.text ?? ''
  const words = countWords(first)
  const problems: string[] = []
  let score = 0
  if (words >= 4 && !/\?["'”’)]*$/.test(first)) score += 10
  else problems.push(words < 4 ? 'too short to be an answer' : 'it is a question')
  if (!WARM_UP.test(first)) score += 15
  else problems.push('it warms up before the point')
  if (words <= 20) score += 15
  else {
    if (words <= 30) score += 7
    problems.push(`it runs ${words} words, aim for 20 or fewer`)
  }
  return {
    id: 'answer',
    name: 'Answer up front',
    score,
    max: 40,
    detail:
      problems.length === 0
        ? `Opens with a direct ${words}-word statement.`
        : `First sentence: ${problems.join('; ')}.`,
  }
}

function checkEntities(text: string): AeoCheck {
  const entities = findEntities(text)
  const shown = entities.slice(0, 5).join(', ')
  return {
    id: 'entities',
    name: 'Entities',
    score: Math.min(entities.length, 3) * 10,
    max: 30,
    detail:
      entities.length === 0
        ? 'No names or figures found. Say who, what, and how much.'
        : `Names and figures found: ${shown}${entities.length > 5 ? `, and ${entities.length - 5} more` : ''}.`,
  }
}

function checkLength(text: string): AeoCheck {
  const words = countWords(text)
  let score = 0
  if (words >= 40 && words <= 200) score = 30
  else if (words >= 20 && words <= 300) score = 18
  else if (words >= 10) score = 8
  const advice =
    words < 40 ? 'Aim for 40 to 200.' : words > 200 ? 'Aim for 200 or fewer.' : 'In the 40 to 200 range.'
  return {
    id: 'length',
    name: 'Length',
    score,
    max: 30,
    detail: `${words} ${words === 1 ? 'word' : 'words'}. ${advice}`,
  }
}

export function scoreAeo(text: string): AeoReport {
  const checks = [checkAnswer(text), checkEntities(text), checkLength(text)]
  return { score: checks.reduce((sum, check) => sum + check.score, 0), checks }
}

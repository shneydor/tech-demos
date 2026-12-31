export interface Sentence {
  text: string
  paragraph: number
  bullet: boolean
}

export interface ParsedDraft {
  sentences: Sentence[]
  hashtags: string
}

const BULLET = /^\s*(?:[-*•–→]|\d+[.)])\s+/
const TRAILING_TAGS = /(^|[\n.!?…]\s*)((?:#[\p{L}\p{N}_]+\s*)+)$/u

export function splitSentences(line: string): string[] {
  const out: string[] = []
  let start = 0
  for (const match of line.matchAll(/[.!?…]+["'”’)\]]*(?=\s|$)/g)) {
    const end = match.index + match[0].length
    const next = line.slice(end).trimStart()
    const lastWord = line.slice(start, end).split(/\s/).at(-1) ?? ''
    const isAbbreviation = /^(?:mr|mrs|ms|dr|vs|st|no|e\.g|i\.e)\.$/i.test(lastWord)
    if (next && (/^\p{Ll}/u.test(next) || isAbbreviation)) continue
    out.push(line.slice(start, end).trim())
    start = end
  }
  const rest = line.slice(start).trim()
  if (rest) out.push(rest)
  return out.filter(Boolean)
}

export function parseDraft(draft: string): ParsedDraft {
  let text = draft.replace(/\r\n?/g, '\n').trim()
  let hashtags = ''
  const tags = text.match(TRAILING_TAGS)
  if (tags) {
    const rest = text.slice(0, text.length - tags[2].length).trim()
    if (rest) {
      hashtags = tags[2].trim().replace(/\s+/g, ' ')
      text = rest
    }
  }

  const sentences: Sentence[] = []
  let paragraph = 0
  for (const line of text.split('\n')) {
    if (!line.trim()) continue
    if (BULLET.test(line)) {
      sentences.push({ text: line.replace(BULLET, '').trim(), paragraph, bullet: true })
    } else {
      for (const sentence of splitSentences(line)) {
        sentences.push({ text: sentence, paragraph, bullet: false })
      }
    }
    paragraph += 1
  }
  return { sentences: sentences.filter((s) => s.text), hashtags }
}

export function countWords(text: string): number {
  return text.match(/[\p{L}\p{N}][\p{L}\p{N}'’.@%-]*/gu)?.length ?? 0
}

export function isHebrew(text: string): boolean {
  const hebrew = text.match(/[\u05d0-\u05ea]/g)?.length ?? 0
  const latin = text.match(/[a-z]/gi)?.length ?? 0
  return hebrew > latin
}

export function capitalize(text: string): string {
  return text.replace(/^\p{Ll}/u, (letter) => letter.toUpperCase())
}

/** Largest n in [0, max] for which fits(n) holds, assuming fits is monotonic. Returns 0 if none does. */
export function largestFitting(max: number, fits: (n: number) => boolean): number {
  let low = 0
  let high = max
  while (low < high) {
    const mid = Math.ceil((low + high) / 2)
    if (fits(mid)) low = mid
    else high = mid - 1
  }
  return low
}

export function truncate(text: string, fits: (candidate: string) => boolean): string {
  if (fits(text)) return text
  const words = text.split(/\s+/)
  const byWords = (n: number) => `${words.slice(0, n).join(' ').replace(/[\s,;:.!?-]+$/, '')}…`
  const wordCount = largestFitting(words.length - 1, (n) => fits(byWords(n)))
  if (wordCount > 0) return byWords(wordCount)
  const characters = Array.from(text)
  const byCharacters = (n: number) => `${characters.slice(0, n).join('')}…`
  return byCharacters(largestFitting(characters.length - 1, (n) => fits(byCharacters(n))))
}

import type { Fit } from './catalog.ts'

export type FlagKind = 'dash' | 'buzzword' | 'bait' | 'fit'

export type Flag = { kind: FlagKind; match: string; advice: string }

const BUZZWORDS = [
  /\bleverag(?:e|es|ed|ing)\b/gi,
  /\bseamless(?:ly)?\b/gi,
  /\bgame[- ]?chang(?:ing|ers?)\b/gi,
  /\bsynerg(?:y|ies|istic|ize|ise)\b/gi,
  /\bcutting[- ]edge\b/gi,
  /\brevolutioni[sz](?:e|es|ed|ing)\b/gi,
  /\bempower(?:s|ed|ing|ment)?\b/gi,
  /\bholistic(?:ally)?\b/gi,
  /\bstreamlin(?:e|es|ed|ing)\b/gi,
  /\bdeep[- ]div(?:e|es|ed|ing)\b/gi,
]

const BAIT = [
  /\bstop scrolling\b/gi,
  /\bread this (?:twice|first|before)\b/gi,
  /\bsave this\b/gi,
  /\byou can save\b/gi,
  /\bcomment below\b/gi,
  // Named as off-voice by the catalog's own fit notes.
  /\blet me explain\b/gi,
  /\blike a pro\b/gi,
  /\b(?:go|goes|going|went) (?:super )?viral\b/gi,
  /\bdoes(?:n['’]t| not) want you to know\b/gi,
]

const DASHES = [/—|-{2,}/g]

const RULES: { kind: FlagKind; patterns: RegExp[]; advice: string }[] = [
  { kind: 'dash', patterns: DASHES, advice: 'Use a comma or a full stop.' },
  { kind: 'buzzword', patterns: BUZZWORDS, advice: 'Say what it actually does.' },
  { kind: 'bait', patterns: BAIT, advice: 'Cut it. It asks for engagement instead of earning it.' },
]

export function checkVoice(text: string, fit?: Fit): Flag[] {
  const flags: Flag[] = []
  for (const { kind, patterns, advice } of RULES) {
    const seen = new Set<string>()
    for (const pattern of patterns) {
      for (const [match] of text.matchAll(pattern)) {
        const key = match.toLowerCase()
        if (seen.has(key)) continue
        seen.add(key)
        flags.push({ kind, match, advice })
      }
    }
  }
  if (fit === 'low') {
    flags.push({
      kind: 'fit',
      match: 'low-fit style',
      advice: 'This style tends to read as engagement bait.',
    })
  }
  return flags
}

import { splitSentences } from './text.ts'

export type NetworkId = 'linkedin' | 'x' | 'reddit' | 'tiktok'

export interface Network {
  id: NetworkId
  name: string
  hint: string
}

export interface Meter {
  label: string
  used: number
  limit: number
}

export const NETWORKS: Network[] = [
  { id: 'linkedin', name: 'LinkedIn', hint: 'Up to 3,000 characters.' },
  { id: 'x', name: 'X', hint: 'Up to 280 on a free account. Links count as 23, emoji as 2.' },
  {
    id: 'reddit',
    name: 'Reddit',
    hint: 'Your first sentence becomes the title (300). The rest is the body (40,000).',
  },
  { id: 'tiktok', name: 'TikTok caption', hint: 'Up to 2,200 characters, hashtags included.' },
]

export function getNetwork(id: NetworkId): Network {
  return NETWORKS.find((network) => network.id === id)!
}

const LINK = /https?:\/\/\S+|\b(?:[a-z0-9-]+\.)+(?:com|org|net|io|ai|dev|co|app|now)\b(?:\/\S*)?/gi
const segmenter = new Intl.Segmenter('en', { granularity: 'grapheme' })

/** X's weighted length: links are 23, most scripts 1 per character, emoji and CJK 2. */
export function xLength(text: string): number {
  let total = 0
  const withoutLinks = text.normalize('NFC').replace(LINK, () => {
    total += 23
    return ''
  })
  if (/^[\u0000-\u10ff]*$/.test(withoutLinks)) return total + withoutLinks.length
  for (const { segment } of segmenter.segment(withoutLinks)) {
    if (/\p{Extended_Pictographic}|\p{Regional_Indicator}/u.test(segment)) {
      total += 2
      continue
    }
    for (const character of segment) {
      const code = character.codePointAt(0)!
      const isSingle =
        code <= 0x10ff ||
        (code >= 0x2000 && code <= 0x200d) ||
        (code >= 0x2010 && code <= 0x201f) ||
        (code >= 0x2032 && code <= 0x2037)
      total += isSingle ? 1 : 2
    }
  }
  return total
}

export function splitReddit(text: string): { title: string; body: string } {
  const trimmed = text.trim()
  const firstLine = trimmed.split('\n', 1)[0]
  const title = splitSentences(firstLine)[0] ?? ''
  return { title, body: trimmed.slice(title.length).trim() }
}

export function measure(network: NetworkId, text: string): Meter[] {
  const trimmed = text.trim()
  switch (network) {
    case 'linkedin':
      return [{ label: 'Characters', used: trimmed.length, limit: 3000 }]
    case 'x':
      return [{ label: 'Characters', used: xLength(trimmed), limit: 280 }]
    case 'tiktok':
      return [{ label: 'Characters', used: trimmed.length, limit: 2200 }]
    case 'reddit': {
      const { title, body } = splitReddit(trimmed)
      return [
        { label: 'Title', used: title.length, limit: 300 },
        { label: 'Body', used: body.length, limit: 40000 },
      ]
    }
  }
}

export function fitsNetwork(network: NetworkId, text: string): boolean {
  return measure(network, text).every((meter) => meter.used <= meter.limit)
}

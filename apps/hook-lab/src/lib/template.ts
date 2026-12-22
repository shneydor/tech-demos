export type Part =
  | { kind: 'text'; value: string }
  | { kind: 'slot'; index: number; label: string }

const SLOT = /\[([^\]]+)\]/g

export function parseTemplate(text: string): Part[] {
  const parts: Part[] = []
  let last = 0
  let index = 0
  for (const match of text.matchAll(SLOT)) {
    if (match.index > last) parts.push({ kind: 'text', value: text.slice(last, match.index) })
    parts.push({ kind: 'slot', index, label: match[1] })
    index += 1
    last = match.index + match[0].length
  }
  if (last < text.length) parts.push({ kind: 'text', value: text.slice(last) })
  return parts
}

export function slotLabels(text: string): string[] {
  return parseTemplate(text).flatMap((part) => (part.kind === 'slot' ? [part.label] : []))
}

export type Values = readonly (string | undefined)[]

/** Blank values keep their `[placeholder]`, so a missing fact is never papered over. */
export function fillTemplate(text: string, values: Values): string {
  return parseTemplate(text)
    .map((part) => {
      if (part.kind === 'text') return part.value
      return values[part.index]?.trim() || `[${part.label}]`
    })
    .join('')
}

export function countBlanks(text: string): number {
  return slotLabels(text).length
}

export function startsSentence(text: string, slotIndex: number): boolean {
  let before = ''
  for (const part of parseTemplate(text)) {
    if (part.kind === 'slot' && part.index === slotIndex) break
    before += part.kind === 'text' ? part.value : `[${part.label}]`
  }
  return before === '' || /[.!?]\s+$/.test(before)
}

export function capitalise(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1)
}

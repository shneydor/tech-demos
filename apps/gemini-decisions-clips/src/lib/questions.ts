export type Check = {
  id: string
  phrase: string
  custom: boolean
  selected: boolean
}

export type NoulQuestion = {
  type: 'noul'
  instructions: string
  criteria: {
    true_description: string
    false_description: string
  }
}

export const PRESETS: Check[] = [
  { id: 'people_on_stage', phrase: 'people on stage', custom: false, selected: false },
  { id: 'dark_room', phrase: 'dark room', custom: false, selected: false },
  { id: 'outdoors', phrase: 'outdoors', custom: false, selected: false },
  { id: 'water', phrase: 'water', custom: false, selected: false },
  { id: 'an_animal', phrase: 'an animal', custom: false, selected: false },
  { id: 'nighttime', phrase: 'nighttime', custom: false, selected: false },
]

export const MAX_CHECKS = 8

export function questionKey(phrase: string, taken: ReadonlySet<string>): string {
  const slug = phrase
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48)

  let base = slug
  if (!/^[a-z]/.test(base)) {
    base = `q-${base}`.replace(/-+$/g, '')
  }
  if (!/^[a-z0-9-]+$/.test(base) || base === 'q') {
    base = 'check'
  }
  base = base.slice(0, 48)

  let key = base
  let n = 2
  while (taken.has(key)) {
    const suffix = `-${n++}`
    key = `${base.slice(0, 64 - suffix.length)}${suffix}`
  }
  return key
}

export function noulQuestion(phrase: string): NoulQuestion {
  const trimmed = phrase.trim().replace(/\s+/g, ' ')
  const instructions = /[?？]$/.test(trimmed) ? trimmed : `Does this picture show ${trimmed}?`
  const bare = trimmed.replace(/[?？]+$/, '')
  return {
    type: 'noul',
    instructions,
    criteria: {
      true_description: `The picture matches: ${bare}.`,
      false_description: `The picture does not match: ${bare}.`,
    },
  }
}

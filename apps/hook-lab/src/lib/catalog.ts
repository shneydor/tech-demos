import raw from '../hooks.json'

export type Fit = 'high' | 'medium' | 'low'

export type Template = { n: number; text: string }

export type Style = {
  style: number
  name: string
  range: [number, number]
  why_it_works: string | null
  fit: Fit
  fit_note: string
  templates: Template[]
}

export type Entry = { template: Template; style: Style }

const catalog = raw as unknown as {
  credit: string
  source_url: string
  note: string
  categories: Style[]
}

export const SOURCE_URL = catalog.source_url
export const STYLES: readonly Style[] = catalog.categories
export const ENTRIES: readonly Entry[] = STYLES.flatMap((style) =>
  style.templates.map((template) => ({ template, style })),
)

const byNumber = new Map(ENTRIES.map((entry) => [entry.template.n, entry]))

export function entryFor(n: number): Entry {
  const entry = byNumber.get(n)
  if (!entry) throw new Error(`No template #${n} in the catalog`)
  return entry
}

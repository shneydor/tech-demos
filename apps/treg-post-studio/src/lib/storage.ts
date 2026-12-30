import { NETWORKS, type NetworkId } from './networks.ts'

const KEY = 'treg-post-studio:draft:v1'

export interface SavedDraft {
  text: string
  network: NetworkId
}

const EMPTY: SavedDraft = { text: '', network: 'linkedin' }

export function parseSaved(raw: string | null): SavedDraft {
  if (!raw) return EMPTY
  try {
    const value = JSON.parse(raw) as Partial<SavedDraft> | null
    const network = NETWORKS.find(({ id }) => id === value?.network)?.id ?? EMPTY.network
    return { text: typeof value?.text === 'string' ? value.text : '', network }
  } catch {
    return EMPTY
  }
}

export function loadDraft(): SavedDraft {
  try {
    return parseSaved(localStorage.getItem(KEY))
  } catch {
    return EMPTY
  }
}

export function saveDraft(draft: SavedDraft): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(draft))
    return true
  } catch {
    return false
  }
}

const KEY_NAME = 'gemini-decisions-clips-api-key'
const MODE_NAME = 'gemini-decisions-clips-key-persist'

export type StoredKey = {
  apiKey: string
  persist: boolean
}

export function loadKey(): StoredKey {
  const persist = localStorage.getItem(MODE_NAME) === 'local'
  if (persist) {
    return { apiKey: localStorage.getItem(KEY_NAME) ?? '', persist: true }
  }
  return { apiKey: sessionStorage.getItem(KEY_NAME) ?? '', persist: false }
}

export function saveKey(apiKey: string, persist: boolean): void {
  const value = apiKey
  if (persist) {
    localStorage.setItem(MODE_NAME, 'local')
    sessionStorage.removeItem(KEY_NAME)
    if (value) localStorage.setItem(KEY_NAME, value)
    else localStorage.removeItem(KEY_NAME)
    return
  }
  localStorage.removeItem(MODE_NAME)
  localStorage.removeItem(KEY_NAME)
  if (value) sessionStorage.setItem(KEY_NAME, value)
  else sessionStorage.removeItem(KEY_NAME)
}

export function clearKey(): void {
  localStorage.removeItem(MODE_NAME)
  localStorage.removeItem(KEY_NAME)
  sessionStorage.removeItem(KEY_NAME)
}

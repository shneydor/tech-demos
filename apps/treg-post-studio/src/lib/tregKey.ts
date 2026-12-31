const KEY = 'treg-post-studio:treg-key'

type SessionStore = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

/** An invalid header value makes fetch throw the same error as a blocked call, so reject it first. */
export function isUsableKey(value: string): boolean {
  return /^[\x21-\x7e]{8,512}$/.test(value)
}

function store(): SessionStore | null {
  try {
    return sessionStorage
  } catch {
    return null
  }
}

export function readKey(session = store()): string | null {
  try {
    const value = session?.getItem(KEY) ?? null
    return value !== null && isUsableKey(value) ? value : null
  } catch {
    return null
  }
}

/** Session only, by design. Returns false if the key is malformed or the browser refuses to keep it. */
export function saveKey(value: string, session = store()): boolean {
  const key = value.trim()
  if (!session || !isUsableKey(key)) return false
  try {
    session.setItem(KEY, key)
    return true
  } catch {
    return false
  }
}

export function clearKey(session = store()): void {
  try {
    session?.removeItem(KEY)
  } catch {
    // Storage is blocked, so nothing was saved.
  }
}

import { expect, test } from 'bun:test'
import { clearKey, isUsableKey, readKey, saveKey } from './tregKey.ts'

function memory() {
  const items = new Map<string, string>()
  return {
    items,
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
    removeItem: (key: string) => void items.delete(key),
  }
}

/** Installs both browser stores, so a write to the wrong one is caught. */
function withBrowserStores(run: (session: ReturnType<typeof memory>, local: ReturnType<typeof memory>) => void) {
  const session = memory()
  const local = memory()
  const names = ['sessionStorage', 'localStorage'] as const
  const before = names.map((name) => Object.getOwnPropertyDescriptor(globalThis, name))
  Object.defineProperty(globalThis, 'sessionStorage', { value: session, configurable: true })
  Object.defineProperty(globalThis, 'localStorage', { value: local, configurable: true })
  try {
    run(session, local)
  } finally {
    names.forEach((name, index) => {
      const descriptor = before[index]
      if (descriptor) Object.defineProperty(globalThis, name, descriptor)
      else Reflect.deleteProperty(globalThis, name)
    })
  }
}

test('the key goes to sessionStorage and never to localStorage', () => {
  withBrowserStores((session, local) => {
    expect(saveKey('  test-key-123  ')).toBe(true)
    expect(readKey()).toBe('test-key-123')
    expect([...session.items.values()]).toEqual(['test-key-123'])
    expect(local.items.size).toBe(0)
  })
})

test('a new session starts without the key', () => {
  withBrowserStores(() => saveKey('test-key-123'))
  withBrowserStores(() => expect(readKey()).toBeNull())
})

test('clearing leaves nothing behind', () => {
  withBrowserStores((session) => {
    saveKey('test-key-123')
    clearKey()
    expect(readKey()).toBeNull()
    expect(session.items.size).toBe(0)
  })
})

test('rejects values that cannot be a header', () => {
  for (const bad of ['', 'short', 'has a space', 'line\nbreak-key', 'ключ-ключ-ключ', 'x'.repeat(513)]) {
    expect(isUsableKey(bad)).toBe(false)
    expect(saveKey(bad, memory())).toBe(false)
  }
})

test('blocked storage means no key, not a crash', () => {
  const refuse = () => {
    throw new Error('denied')
  }
  const blocked = { getItem: refuse, setItem: refuse, removeItem: refuse }
  expect(saveKey('test-key-123', blocked)).toBe(false)
  expect(readKey(blocked)).toBeNull()
  expect(() => clearKey(blocked)).not.toThrow()
})

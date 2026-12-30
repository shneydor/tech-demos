import { describe, expect, test } from 'bun:test'
import { findEntities, scoreAeo } from './aeo.ts'
import { parseSaved } from './storage.ts'

const part = (text: string, id: string) => scoreAeo(text).checks.find((check) => check.id === id)!

describe('AEO heuristic', () => {
  test('rewards a direct opening over a warm-up or a question', () => {
    expect(part('A public help page cuts repeat tickets.', 'answer').score).toBe(40)
    expect(part("I'm excited to share our help page.", 'answer').score).toBe(25)
    expect(part('Do help pages cut repeat tickets?', 'answer').score).toBe(30)
  })

  test('finds names and figures but not ordinary sentence openers', () => {
    expect(findEntities('The page went live in March. I asked Dana Levi at IBM about 40% of it.')).toEqual([
      'March',
      'Dana Levi',
      'IBM',
      '40%',
    ])
  })

  test('never leaves 0 to 100', () => {
    expect(scoreAeo('').score).toBeGreaterThanOrEqual(0)
    const best = `The Acme team cut tickets by 40% in March with one page. ${'It lists short answers. '.repeat(10)}`
    expect(scoreAeo(best).score).toBe(100)
  })
})

describe('saved draft', () => {
  test('falls back safely on missing or damaged data', () => {
    const empty = { text: '', network: 'linkedin' } as const
    expect(parseSaved(null)).toEqual(empty)
    expect(parseSaved('{oops')).toEqual(empty)
    expect(parseSaved('null')).toEqual(empty)
    expect(parseSaved('{"text":5,"network":"myspace"}')).toEqual(empty)
    expect(parseSaved('{"text":"Hi","network":"x"}')).toEqual({ text: 'Hi', network: 'x' })
  })
})

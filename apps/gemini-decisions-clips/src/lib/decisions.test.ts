import { describe, expect, test } from 'bun:test'
import { DECISIONS_MODEL, DECISIONS_URL, decisionRequestBody, readDecisionResult } from './decisions.ts'
import { noulQuestion, questionKey } from './questions.ts'
import { meanYes, rankClips } from './rank.ts'

describe('decision request', () => {
  test('uses the documented endpoint, model, and image block', () => {
    expect(DECISIONS_URL).toBe('https://generativelanguage.googleapis.com/v1beta/decisions')
    const body = decisionRequestBody('abc', 'image/jpeg', {
      people_on_stage: noulQuestion('people on stage'),
    })
    expect(body.model).toBe(DECISIONS_MODEL)
    expect(body.model).toBe('gemini-decision-1')
    expect(body.input).toEqual([
      { type: 'image', data: 'abc', mime_type: 'image/jpeg', resolution: 'low' },
    ])
    expect(body.questions.people_on_stage.type).toBe('noul')
    expect(body.questions.people_on_stage.instructions).toBe('Does this picture show people on stage?')
    expect(body.questions.people_on_stage.criteria.true_description).toContain('people on stage')
  })

  test('keeps a question that already ends with a question mark', () => {
    expect(noulQuestion('Is there a boat?').instructions).toBe('Is there a boat?')
  })
})

describe('decision response', () => {
  test('reads a documented noul answer and zero output tokens', () => {
    const result = readDecisionResult(
      {
        answers: { is_damaged: { type: 'noul', noul: 0.99, confidence: 0.99 } },
        usage: {
          total_input_tokens: 100,
          input_tokens_by_modality: [{ modality: 'text', tokens: 100 }],
          total_output_tokens: 0,
          total_tokens: 100,
        },
      },
      ['is_damaged'],
    )
    expect(result.answers.is_damaged).toEqual({ type: 'noul', noul: 0.99, confidence: 0.99 })
    expect(result.usage).toEqual({ total_input_tokens: 100, total_output_tokens: 0 })
  })

  test('rejects a payload that has no yes/no probability', () => {
    expect(() =>
      readDecisionResult({ answers: { people_on_stage: { type: 'noul', confidence: 0.5 } } }, [
        'people_on_stage',
      ]),
    ).toThrow(/yes\/no probability/)
  })
})

describe('ranking', () => {
  test('sorts by mean P(yes) and leaves unscored items in library order', () => {
    const items = [{ id: 'a' }, { id: 'b' }, { id: 'c' }]
    const scores: Record<string, number | null> = { a: 0.2, b: null, c: 0.8 }
    expect(rankClips(items, (item) => scores[item.id] ?? null).map((item) => item.id)).toEqual([
      'c',
      'a',
      'b',
    ])
  })

  test('mean uses only the selected checks', () => {
    const score = meanYes(
      { outdoors: { noul: 0.2 }, water: { noul: 0.8 } },
      [{ id: 'outdoors' }, { id: 'water' }],
    )
    expect(score).toBeCloseTo(0.5)
    expect(meanYes({ outdoors: { noul: 0.2 } }, [{ id: 'outdoors' }, { id: 'water' }])).toBeNull()
  })
})

describe('question keys', () => {
  test('stays inside the documented key alphabet', () => {
    const taken = new Set(['people'])
    const key = questionKey('People!!!', taken)
    expect(key).toBe('people-2')
    expect(questionKey('???', new Set())).toBe('check')
    expect(questionKey('123 boats', new Set())).toBe('q-123-boats')
    expect(key).toMatch(/^[A-Za-z0-9_-]+$/)
  })
})

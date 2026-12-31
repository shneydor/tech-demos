import { describe, expect, test } from 'bun:test'
import { EXAMPLE_WEEK } from './data'
import { assignQuadrant, explain, FREQUENCY, scoreParts, scoreTask, WEIGHTS } from './rubric'
import { makeTask } from './testTask'
import { FREQUENCIES } from './types'

describe('readiness', () => {
  test('weights add up to 100', () => {
    expect(Object.values(WEIGHTS).reduce((a, b) => a + b, 0)).toBe(100)
  })

  test('best case is 100, worst case is only the repetition points', () => {
    expect(scoreTask(makeTask({ frequency: 'daily', judgment: 1, ruleBased: 5 })).readiness).toBe(100)
    expect(
      scoreTask(makeTask({ frequency: 'monthly', judgment: 5, ruleBased: 1, inputs: ' ', tools: '' })).readiness,
    ).toBe(2)
  })

  test('each part follows its published formula', () => {
    expect(scoreParts(makeTask({ judgment: 2, ruleBased: 4 }))).toEqual({
      rules: 33.75,
      judgment: 26.25,
      repetition: 6,
      inputs: 5,
      tools: 5,
    })
  })

  test('more rules raise it, more judgment lowers it', () => {
    const base = scoreTask(makeTask()).readiness
    expect(scoreTask(makeTask({ ruleBased: 4 })).readiness).toBeGreaterThan(base)
    expect(scoreTask(makeTask({ judgment: 4 })).readiness).toBeLessThan(base)
  })
})

describe('value', () => {
  test('is hours saved times frequency weight', () => {
    const score = scoreTask(makeTask({ frequency: 'daily', judgment: 1, ruleBased: 5, hoursPerWeek: 4 }))
    expect(score.hoursSaved).toBe(4)
    expect(score.value).toBe(6)
  })

  test('counts no saved hours under the readiness floor', () => {
    const score = scoreTask(makeTask({ hoursPerWeek: 40, judgment: 5, ruleBased: 1 }))
    expect(score.readiness).toBe(16)
    expect(score.hoursSaved).toBe(0)
    expect(score.quadrant).toBe('human')
    expect(explain(makeTask({ judgment: 5, ruleBased: 1 }))).toContain('below 30')
  })

  test('repetition and weight rank the scheduled frequencies the same way', () => {
    const scheduled = FREQUENCIES.filter((f) => f !== 'ondemand').map((f) => FREQUENCY[f])
    for (let i = 1; i < scheduled.length; i++) {
      expect(scheduled[i]!.weight).toBeLessThan(scheduled[i - 1]!.weight)
      expect(scheduled[i]!.repetition).toBeLessThan(scheduled[i - 1]!.repetition)
    }
  })
})

describe('quadrants', () => {
  test('lines are inclusive on the high side', () => {
    expect(assignQuadrant(65, 1)).toBe('automate')
    expect(assignQuadrant(64, 1)).toBe('assist')
    expect(assignQuadrant(65, 0.99)).toBe('ignore')
    expect(assignQuadrant(64, 0.99)).toBe('human')
  })

  test('an override wins but keeps the rubric answer', () => {
    const score = scoreTask(
      makeTask({ judgment: 1, ruleBased: 5, override: { quadrant: 'human', x: 0.2, y: 0.2 } }),
    )
    expect(score.quadrant).toBe('human')
    expect(score.suggested).toBe('automate')
    expect(score.overridden).toBe(true)
  })

  test('the example week lands in all four quadrants', () => {
    const result = Object.fromEntries(
      EXAMPLE_WEEK.map((t) => [t.name, scoreTask(makeTask(t)).quadrant]),
    )
    expect(result).toEqual({
      'Discovery call prep': 'assist',
      'Architecture diagrams': 'assist',
      'POC scaffolding': 'assist',
      'Customer follow-up emails': 'assist',
      'RFP answers': 'assist',
      'Demo environment resets': 'automate',
      'Internal status updates': 'automate',
      'Cost estimates': 'ignore',
      'Live discovery calls': 'human',
    })
  })
})

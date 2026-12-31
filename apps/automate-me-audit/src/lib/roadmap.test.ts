import { describe, expect, test } from 'bun:test'
import { buildRoadmap, sumHours } from './roadmap'
import { makeTask } from './testTask'

const ready = { judgment: 1, ruleBased: 5 } as const
const names = (items: { task: { name: string } }[]) => items.map((i) => i.task.name)

describe('roadmap', () => {
  test('keeps value order across this week, this month and later', () => {
    const plan = buildRoadmap([
      makeTask({ name: 'small auto', hoursPerWeek: 2, ...ready }),
      makeTask({ name: 'big assist', hoursPerWeek: 10 }),
      makeTask({ name: 'better auto', hoursPerWeek: 3, ...ready }),
      makeTask({ name: 'mid assist', hoursPerWeek: 4 }),
      makeTask({ name: 'low assist', hoursPerWeek: 2.5 }),
    ])
    const ordered = [...plan.week, ...plan.month, ...plan.later]
    expect(names(plan.week)).toEqual(['big assist'])
    expect(names(plan.month)).toEqual(['better auto', 'mid assist', 'small auto'])
    expect(names(plan.later)).toEqual(['low assist'])
    for (let i = 1; i < ordered.length; i++) {
      expect(ordered[i]!.value).toBeLessThanOrEqual(ordered[i - 1]!.value)
    }
  })

  test('falls back to the top assist task', () => {
    const plan = buildRoadmap([
      makeTask({ name: 'a', hoursPerWeek: 3 }),
      makeTask({ name: 'b', hoursPerWeek: 5 }),
    ])
    expect(names(plan.week)).toEqual(['b'])
  })

  test('month holds three, later holds the rest, both by value', () => {
    const plan = buildRoadmap(
      [3, 7, 4, 6, 2, 5].map((h) => makeTask({ name: `h${h}`, hoursPerWeek: h, ...ready })),
    )
    expect(names(plan.week)).toEqual(['h7'])
    expect(names(plan.month)).toEqual(['h6', 'h5', 'h4'])
    expect(names(plan.later)).toEqual(['h3', 'h2'])
  })

  test('orders by value, not raw hours', () => {
    const plan = buildRoadmap([
      makeTask({ name: 'first', hoursPerWeek: 9, ...ready }),
      makeTask({ name: 'monthly', hoursPerWeek: 4, frequency: 'monthly', ...ready }),
      makeTask({ name: 'daily', hoursPerWeek: 3, frequency: 'daily', ...ready }),
    ])
    expect(names(plan.month)).toEqual(['daily', 'monthly'])
  })

  test('ties break on repetition and do not depend on input order', () => {
    const a = makeTask({ name: 'a', ...ready })
    const b = makeTask({ name: 'b', ...ready })
    expect(names(buildRoadmap([b, a]).week)).toEqual(['a'])
    expect(names(buildRoadmap([a, b]).week)).toEqual(['a'])
  })

  test('totals count only planned tasks', () => {
    const plan = buildRoadmap([
      makeTask({ name: 'auto', hoursPerWeek: 4, frequency: 'daily', ...ready }),
      makeTask({ name: 'human', hoursPerWeek: 6, judgment: 5, ruleBased: 1 }),
      makeTask({ name: 'tiny', hoursPerWeek: 0.5, ...ready }),
    ])
    expect(plan.totalHours).toBe(10.5)
    expect(plan.reclaimable).toBe(4)
    expect(plan.reclaimable).toBe(sumHours([...plan.week, ...plan.month, ...plan.later]))
    expect(names(plan.offPlan)).toEqual(['human', 'tiny'])
    expect(plan.hoursByQuadrant).toEqual({ automate: 4, assist: 0, human: 6, ignore: 0.5 })
  })

  test('overrides move tasks on and off the plan', () => {
    const at = { x: 0.5, y: 0.5 }
    const plan = buildRoadmap([
      makeTask({ name: 'kept', ...ready, override: { quadrant: 'human', ...at } }),
      makeTask({ name: 'forced', hoursPerWeek: 10, judgment: 5, ruleBased: 1, override: { quadrant: 'assist', ...at } }),
    ])
    expect(names(plan.week)).toEqual(['forced'])
    expect(plan.reclaimable).toBe(1.6)
    expect(names(plan.offPlan)).toEqual(['kept'])
  })

  test('handles an empty week', () => {
    const plan = buildRoadmap([])
    expect(plan.week).toEqual([])
    expect(plan.reclaimable).toBe(0)
  })
})

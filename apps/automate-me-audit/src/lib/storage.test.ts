import { describe, expect, test } from 'bun:test'
import { makeTask } from './testTask'
import { deserialize, serialize } from './storage'

describe('storage', () => {
  test('round-trips tasks, overrides and patterns', () => {
    const tasks = [
      makeTask({ pattern: 'slides', override: { quadrant: 'assist', x: 0.3, y: 0.8 } }),
      makeTask({ name: 'b', source: 'example' }),
    ]
    expect(deserialize(serialize(tasks))).toEqual(tasks)
  })

  test('survives junk', () => {
    for (const text of [null, '', '{', 'null', '[]', '{"version":2,"tasks":[]}', '{"version":1,"tasks":[1,null]}']) {
      expect(deserialize(text)).toEqual([])
    }
  })

  test('drops only the malformed tasks', () => {
    const good = makeTask()
    const text = JSON.stringify({
      version: 1,
      tasks: [good, { ...good, judgment: 9 }, { ...good, hoursPerWeek: -1 }, { ...good, frequency: 'hourly' }],
    })
    expect(deserialize(text)).toEqual([good])
  })
})

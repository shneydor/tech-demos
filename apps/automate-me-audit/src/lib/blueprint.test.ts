import { describe, expect, test } from 'bun:test'
import { buildBlueprint, detectPattern } from './blueprint'
import { EXAMPLE_WEEK, TEMPLATES } from './data'
import { makeTask } from './testTask'

describe('blueprints', () => {
  test('picks a pattern from the task name', () => {
    const expected = {
      'Discovery call prep': 'research',
      'Architecture diagrams': 'diagram',
      'POC scaffolding': 'code',
      'Customer follow-up emails': 'message',
      'RFP answers': 'questionnaire',
      'Demo environment resets': 'environment',
      'Internal status updates': 'report',
      'Cost estimates': 'estimate',
      'Live discovery calls': 'live',
      'Sort my inbox': 'message',
      'Weekly report': 'report',
      'Write up call notes': 'notes',
      'Chase people for updates': 'chase',
      'Build slides': 'slides',
      'Answer repeat questions in chat': 'message',
      '1:1s with the team': 'live',
      'Water the plants': 'generic',
    } as const
    for (const [name, pattern] of Object.entries(expected)) {
      expect(`${name}: ${detectPattern(name)}`).toBe(`${name}: ${pattern}`)
    }
  })

  test('every built-in task gets a full blueprint', () => {
    for (const input of [...EXAMPLE_WEEK, ...TEMPLATES]) {
      const b = buildBlueprint(makeTask(input))
      expect(b.pattern).not.toBe('generic')
      expect(b.steps.length).toBeGreaterThanOrEqual(3)
      for (const text of [b.trigger, b.checkpoint, b.mission]) expect(text).not.toBe('')
      expect(b.prompt).not.toContain('undefined')
      for (const part of ['## Mission', '## Trigger', '## Steps', '## Not allowed', '## Needs my ok']) {
        expect(b.prompt).toContain(part)
      }
    }
  })

  test('uses the task inputs and tools, and asks when they are missing', () => {
    const b = buildBlueprint(makeTask({ inputs: 'sheet A, sheet B', tools: '' }))
    expect(b.prompt).toContain('- sheet A\n- sheet B')
    expect(b.prompt).toContain('Not listed yet. Ask me')
  })

  test('the checkpoint follows the quadrant', () => {
    const at = (quadrant: 'assist' | 'human') =>
      buildBlueprint(makeTask({ override: { quadrant, x: 0, y: 0 } })).checkpoint
    expect(at('assist')).toContain('Every run')
    expect(at('human')).toContain('You do the work')
  })

  test('a chosen pattern beats the detected one', () => {
    expect(buildBlueprint(makeTask({ name: 'Weekly report', pattern: 'slides' })).pattern).toBe('slides')
  })
})

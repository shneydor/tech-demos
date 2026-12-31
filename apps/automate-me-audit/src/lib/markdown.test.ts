import { describe, expect, test } from 'bun:test'
import { EXAMPLE_WEEK, fromExample, SOURCE_URL } from './data'
import { toMarkdown } from './markdown'
import { makeTask } from './testTask'

const DATE = '2026-12-31'

describe('markdown export', () => {
  const md = toMarkdown(EXAMPLE_WEEK.map(fromExample), DATE)

  test('has every section, the credit and the estimate label', () => {
    for (const text of [
      '# Automate-Me Audit',
      '### This week',
      '### This month',
      '### Later',
      '### Not on the plan',
      '## Tasks and scores',
      '## Agent blueprints',
      SOURCE_URL,
      'Unofficial',
      'not a measurement',
    ]) {
      expect(md).toContain(text)
    }
  })

  test('labels example data, and only when present', () => {
    expect(md).toContain('Contains example data')
    expect(md.match(/\| example data \|/g)).toHaveLength(EXAMPLE_WEEK.length)
    expect(toMarkdown([makeTask()], DATE)).not.toContain('example data')
    expect(toMarkdown([makeTask({ source: 'template' })], DATE)).toContain('template values')
  })

  test('lists the plan in roadmap order', () => {
    const at = (text: string) => md.indexOf(text)
    expect(at('1. **POC scaffolding**')).toBeGreaterThan(at('### This week'))
    expect(at('1. **Customer follow-up emails**')).toBeGreaterThan(at('### This month'))
    expect(at('2. **Demo environment resets**')).toBeGreaterThan(at('1. **Customer follow-up emails**'))
    expect(at('3. **Discovery call prep**')).toBeGreaterThan(at('2. **Demo environment resets**'))
    expect(at('1. **Architecture diagrams**')).toBeGreaterThan(at('### Later'))
    expect(at('2. **RFP answers**')).toBeGreaterThan(at('1. **Architecture diagrams**'))
    expect(at('3. **Internal status updates**')).toBeGreaterThan(at('2. **RFP answers**'))
  })

  test('includes a prompt per task', () => {
    expect(md.match(/I want to hand off part of my job/g)).toHaveLength(EXAMPLE_WEEK.length)
  })

  test('keeps the table and code blocks intact with awkward names', () => {
    const out = toMarkdown([makeTask({ name: 'a | b\nc', inputs: '```js' })], DATE)
    const line = out.split('\n').find((l) => l.startsWith('| a'))!
    expect(line).toStartWith('| a \\| b c |')
    expect(out).toContain('````text')
  })

  test('records a manual move', () => {
    const out = toMarkdown(
      [makeTask({ judgment: 1, ruleBased: 5, override: { quadrant: 'human', x: 0.1, y: 0.1 } })],
      DATE,
    )
    expect(out).toContain('Keep human (moved by you; rubric said Automate now)')
  })

  test('works with no tasks', () => {
    expect(toMarkdown([], DATE)).toContain('_Nothing here yet._')
  })
})

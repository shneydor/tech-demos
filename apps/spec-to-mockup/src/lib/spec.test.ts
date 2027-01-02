import { describe, expect, test } from 'bun:test'
import {
  EMPTY_ANSWERS,
  RECOMMENDED,
  answeredCount,
  interviewComplete,
  renderSpec,
  thresholdPercent,
} from './spec.ts'

describe('agentic charter interview', () => {
  test('an unanswered interview leaves five open questions', () => {
    const spec = renderSpec(EMPTY_ANSWERS)
    expect(answeredCount(EMPTY_ANSWERS)).toBe(0)
    expect(interviewComplete(EMPTY_ANSWERS)).toBe(false)
    expect(spec).toContain('interview in progress — 5 open')
    expect(spec.match(/OPEN —/g)?.length).toBe(5)
    expect(spec).toContain('Build a support agent for Tidewell.')
    expect(spec).toContain('Tidewell Agentic Charter')
  })

  test('each answer replaces its open line', () => {
    const spec = renderSpec({ ...EMPTY_ANSWERS, firstScreen: 'queue' })
    expect(spec).toContain('The first screen is the live ticket queue.')
    expect(spec).not.toContain('OPEN — What is the first screen')
    expect(spec).toContain('OPEN — Who are the primary users')
    expect(answeredCount({ ...EMPTY_ANSWERS, firstScreen: 'queue' })).toBe(1)
  })

  test('recommended answers sign the charter', () => {
    const spec = renderSpec(RECOMMENDED)
    expect(interviewComplete(RECOMMENDED)).toBe(true)
    expect(spec).toContain('signed — Mara Chen, CTO, Day 1')
    expect(spec).not.toContain('OPEN —')
    expect(spec).toContain('Primary users are Tidewell customers’ dispatch teams')
    expect(spec).toContain('Kickoff eval pass threshold: 85%')
    expect(thresholdPercent(RECOMMENDED)).toBe(85)
  })

  test('v2 charter carries restart constraints and parks billing on the roadmap', () => {
    const spec = renderSpec(RECOMMENDED, 2)
    expect(spec).toContain('v2 — restarted after drift')
    expect(spec).toContain('Do not add billing automation to the Day 1 demo.')
    expect(spec).toContain('Billing automation is parked here')
  })
})

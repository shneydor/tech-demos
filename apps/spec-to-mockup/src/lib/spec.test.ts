import { describe, expect, test } from 'bun:test'
import {
  EMPTY_ANSWERS,
  RECOMMENDED,
  answeredCount,
  interviewComplete,
  renderSpec,
} from './spec.ts'

describe('spec interview', () => {
  test('an unanswered interview leaves four open questions', () => {
    const spec = renderSpec(EMPTY_ANSWERS)
    expect(answeredCount(EMPTY_ANSWERS)).toBe(0)
    expect(interviewComplete(EMPTY_ANSWERS)).toBe(false)
    expect(spec).toContain('interview in progress — 4 open')
    expect(spec.match(/OPEN —/g)?.length).toBe(4)
    expect(spec).toContain('Build an incident triage dashboard for field ops.')
  })

  test('each answer replaces its open line', () => {
    const spec = renderSpec({ ...EMPTY_ANSWERS, firstScreen: 'queue' })
    expect(spec).toContain('The first screen is the live incident queue.')
    expect(spec).not.toContain('OPEN — What is the first screen')
    expect(spec).toContain('OPEN — Who may acknowledge a P1?')
    expect(answeredCount({ ...EMPTY_ANSWERS, firstScreen: 'queue' })).toBe(1)
  })

  test('recommended answers complete the interview', () => {
    const spec = renderSpec(RECOMMENDED)
    expect(interviewComplete(RECOMMENDED)).toBe(true)
    expect(spec).toContain('interview complete')
    expect(spec).not.toContain('OPEN —')
    expect(spec).toContain('Only the on-call lead may acknowledge a P1.')
    expect(spec).toContain('Radio-down freezes new assignments')
  })

  test('v2 spec carries restart constraints', () => {
    const spec = renderSpec(RECOMMENDED, 2)
    expect(spec).toContain('v2 — restarted after drift')
    expect(spec).toContain('Do not add an AI copilot')
    expect(spec).toContain('Queue-first, lead-ack P1, quiet empty, freeze on radio-down.')
  })
})

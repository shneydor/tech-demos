import { describe, expect, test } from 'bun:test'
import {
  acceptSideRequest,
  allVerified,
  canBuild,
  driftLabel,
  evalPasses,
  initialDrift,
  initialSliceStatus,
  keepPatching,
  latestEvalScore,
  markBuilding,
  markVerified,
  offerDrift,
  reopenSlice,
  throwOut,
  verifiedCount,
} from './workflow.ts'

describe('slices', () => {
  test('only the first slice starts ready', () => {
    const status = initialSliceStatus()
    expect(canBuild(status, 'harness')).toBe(true)
    expect(canBuild(status, 'core')).toBe(false)
    expect(status.core).toBe('locked')
  })

  test('verifying a slice unlocks the next one and records an eval score', () => {
    let status = initialSliceStatus()
    status = markBuilding(status, 'harness')
    expect(status.harness).toBe('building')
    status = markVerified(status, 'harness')
    expect(status.harness).toBe('verified')
    expect(status.core).toBe('ready')
    expect(verifiedCount(status)).toBe(1)
    expect(latestEvalScore(status)).toBe(41)
    expect(evalPasses(41)).toBe(false)
    expect(allVerified(status)).toBe(false)
  })

  test('a locked slice cannot start building', () => {
    const status = markBuilding(initialSliceStatus(), 'eval')
    expect(status.eval).toBe('locked')
  })

  test('reopening a slice locks later work', () => {
    let status = initialSliceStatus()
    status = markVerified(markBuilding(status, 'harness'), 'harness')
    status = markVerified(markBuilding(status, 'core'), 'core')
    status = reopenSlice(status, 'harness')
    expect(status.harness).toBe('ready')
    expect(status.core).toBe('locked')
    expect(status.escalate).toBe('locked')
  })

  test('the full eval slice clears the 85 percent threshold', () => {
    expect(evalPasses(91)).toBe(true)
    expect(evalPasses(83)).toBe(false)
  })
})

describe('drift', () => {
  test('accepting the side request tangles the branch', () => {
    const tangled = acceptSideRequest(offerDrift(initialDrift()))
    expect(tangled.phase).toBe('tangled')
    expect(tangled.score).toBe(62)
    expect(driftLabel(tangled.score)).toBe('Diverging')
  })

  test('keep patching raises drift', () => {
    const patched = keepPatching(acceptSideRequest(offerDrift(initialDrift())))
    expect(patched.patches).toBe(1)
    expect(patched.score).toBe(74)
    const worse = keepPatching(patched)
    expect(worse.score).toBe(86)
    expect(driftLabel(worse.score)).toBe('Tangled — restart')
  })

  test('throw out carries constraints, parks billing on the roadmap, and drops the score', () => {
    const restarted = throwOut(keepPatching(acceptSideRequest(offerDrift(initialDrift()))))
    expect(restarted.phase).toBe('restarted')
    expect(restarted.score).toBe(8)
    expect(restarted.carried.length).toBe(4)
    expect(restarted.carried[1]).toContain('billing automation')
    expect(restarted.roadmap[0]).toContain('Production Roadmap')
    expect(driftLabel(restarted.score)).toBe('Clean')
  })
})

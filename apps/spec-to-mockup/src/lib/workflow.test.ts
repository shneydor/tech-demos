import { describe, expect, test } from 'bun:test'
import {
  acceptSideRequest,
  allVerified,
  canBuild,
  driftLabel,
  initialDrift,
  initialSliceStatus,
  keepPatching,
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
    expect(canBuild(status, 'queue')).toBe(true)
    expect(canBuild(status, 'detail')).toBe(false)
    expect(status.detail).toBe('locked')
  })

  test('verifying a slice unlocks the next one', () => {
    let status = initialSliceStatus()
    status = markBuilding(status, 'queue')
    expect(status.queue).toBe('building')
    status = markVerified(status, 'queue')
    expect(status.queue).toBe('verified')
    expect(status.detail).toBe('ready')
    expect(verifiedCount(status)).toBe(1)
    expect(allVerified(status)).toBe(false)
  })

  test('a locked slice cannot start building', () => {
    const status = markBuilding(initialSliceStatus(), 'p1')
    expect(status.p1).toBe('locked')
  })

  test('reopening a slice locks later work', () => {
    let status = initialSliceStatus()
    status = markVerified(markBuilding(status, 'queue'), 'queue')
    status = markVerified(markBuilding(status, 'detail'), 'detail')
    status = reopenSlice(status, 'queue')
    expect(status.queue).toBe('ready')
    expect(status.detail).toBe('locked')
    expect(status.p1).toBe('locked')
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

  test('throw out carries constraints and drops the score', () => {
    const restarted = throwOut(keepPatching(acceptSideRequest(offerDrift(initialDrift()))))
    expect(restarted.phase).toBe('restarted')
    expect(restarted.score).toBe(8)
    expect(restarted.carried.length).toBe(4)
    expect(restarted.carried[1]).toContain('AI copilot')
    expect(driftLabel(restarted.score)).toBe('Clean')
  })
})

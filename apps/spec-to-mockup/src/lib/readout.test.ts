import { describe, expect, test } from 'bun:test'
import { exampleRoi, formatUsd } from './readout.ts'

describe('example ROI preview', () => {
  test('net equals autonomous tasks times unit cost minus model cost', () => {
    const roi = exampleRoi()
    expect(roi.laborValueUsd).toBe(380 * 22)
    expect(roi.netUsd).toBe(380 * 22 - 510)
    expect(roi.label).toContain('example data')
    expect(formatUsd(roi.netUsd)).toBe('$7,850')
  })
})

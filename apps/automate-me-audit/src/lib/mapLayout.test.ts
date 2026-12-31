import { describe, expect, test } from 'bun:test'
import { centerOf, placeMarkers, quadrantAt, topValue, valueToY } from './mapLayout'
import { assignQuadrant } from './rubric'
import { QUADRANTS } from './types'

describe('map layout', () => {
  test('a plotted score always sits in the quadrant the rubric gave it', () => {
    for (const top of [4, 40]) {
      for (let readiness = 0; readiness <= 100; readiness += 5) {
        for (const value of [0, 0.5, 0.99, 1, 1.01, 3, top]) {
          expect(quadrantAt(readiness / 100, valueToY(value, top))).toBe(
            assignQuadrant(readiness, value),
          )
        }
      }
    }
  })

  test('quadrant centers fall inside their quadrant', () => {
    for (const quadrant of QUADRANTS) {
      const { x, y } = centerOf(quadrant)
      expect(quadrantAt(x, y)).toBe(quadrant)
    }
  })

  test('the axis top fits the largest value', () => {
    expect(topValue([])).toBe(3)
    expect(topValue([1, 7.2])).toBe(8)
  })

  test('identical markers are separated without crossing the value line', () => {
    const size = { width: 800, height: 600, radius: 14, lineX: 520, lineY: 300 }
    const markers = ['a', 'b', 'c', 'd'].map((id) => ({ id, x: 300, y: 290, labelWidth: 100 }))
    const tops = placeMarkers(markers, size, []).map((m) => m.top).sort((a, b) => a - b)
    for (let i = 1; i < tops.length; i++) {
      expect(tops[i]! - tops[i - 1]!).toBeGreaterThanOrEqual(28)
    }
    expect(Math.max(...tops)).toBeLessThan(300)
  })

  test('nudging keeps higher values higher', () => {
    const size = { width: 800, height: 600, radius: 14, lineX: 520, lineY: 300 }
    const ys = { low: 285, mid: 280, high: 262, top: 255 }
    const markers = Object.entries(ys).map(([id, y]) => ({ id, x: 300, y, labelWidth: 100 }))
    const order = placeMarkers(markers, size, []).sort((a, b) => a.top - b.top).map((m) => m.id)
    expect(order).toEqual(['top', 'high', 'mid', 'low'])
  })

  test('a crowded phone plot keeps the highest assist task on top', () => {
    const size = { width: 343, height: 440, radius: 14, lineX: 217, lineY: 220 }
    const markers = [
      { id: 'poc', x: 190, y: 40, labelWidth: 0 },
      { id: 'email', x: 202, y: 50, labelWidth: 0 },
      { id: 'prep', x: 196, y: 103, labelWidth: 0 },
      { id: 'rfp', x: 184, y: 190, labelWidth: 0 },
    ]
    const placed = Object.fromEntries(placeMarkers(markers, size, []).map((m) => [m.id, m.top]))
    expect(placed.poc).toBeLessThan(placed.email!)
    expect(placed.email).toBeLessThan(placed.prep!)
    expect(placed.prep).toBeLessThan(placed.rfp!)
    expect(placed.rfp).toBeLessThan(220)
  })

  test('labels flip instead of leaving the plot or crossing the readiness line', () => {
    const size = { width: 800, height: 400, radius: 14, lineX: 520, lineY: 200 }
    const flipAt = (x: number) =>
      placeMarkers([{ id: 'a', x, y: 50, labelWidth: 120 }], size, [])[0]!.flip
    expect(flipAt(750)).toBe(true)
    expect(flipAt(500)).toBe(true)
    expect(flipAt(200)).toBe(false)
    expect(flipAt(540)).toBe(false)
  })
})

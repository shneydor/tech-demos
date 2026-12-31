import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { DAYS } from '../lib/sample.ts'
import type { VariationId } from '../lib/variations.ts'

export interface Series {
  id: VariationId
  letter: string
  name: string
  values: number[]
}

interface Props {
  label: string
  series: Series[]
  winner: VariationId | null
  format: (value: number) => string
  day: number | null
  onDay: (day: number | null) => void
}

const HEIGHT = 300
const MARGIN = { top: 16, right: 40, bottom: 32, left: 52 }
const LABEL_GAP = 20

function niceStep(max: number, count: number): number {
  const rough = max / count
  const power = 10 ** Math.floor(Math.log10(rough))
  const step = [1, 2, 2.5, 5, 10].find((candidate) => candidate * power >= rough)!
  return step * power
}

/** Pushes end-of-line labels apart so close series stay readable. */
function spreadLabels(positions: number[]): number[] {
  const order = positions.map((y, index) => ({ y, index })).sort((a, b) => a.y - b.y)
  for (let i = 1; i < order.length; i += 1) {
    order[i].y = Math.max(order[i].y, order[i - 1].y + LABEL_GAP)
  }
  const bottom = HEIGHT - MARGIN.bottom
  for (let i = order.length - 1; i >= 0; i -= 1) {
    const limit = i === order.length - 1 ? bottom : order[i + 1].y - LABEL_GAP
    order[i].y = Math.min(order[i].y, limit)
  }
  const out: number[] = []
  for (const { y, index } of order) out[index] = y
  return out
}

export function LineChart({ label, series, winner, format, day, onDay }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(720)

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(260, entry.contentRect.width)))
    observer.observe(box.current!)
    return () => observer.disconnect()
  }, [])

  const max = Math.max(...series.flatMap((item) => item.values), Number.EPSILON)
  const step = niceStep(max, 4)
  const top = Math.ceil(max / step) * step
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, index) => index * step)
  const x = (index: number) =>
    MARGIN.left + (index / (DAYS - 1)) * (width - MARGIN.left - MARGIN.right)
  const y = (value: number) =>
    HEIGHT - MARGIN.bottom - (value / top) * (HEIGHT - MARGIN.top - MARGIN.bottom)
  const labelY = spreadLabels(series.map((item) => y(item.values[DAYS - 1])))

  const handlePointer = (event: PointerEvent<SVGSVGElement>) => {
    const offset = event.clientX - event.currentTarget.getBoundingClientRect().left
    const position = (offset - MARGIN.left) / (width - MARGIN.left - MARGIN.right)
    onDay(Math.min(DAYS - 1, Math.max(0, Math.round(position * (DAYS - 1)))))
  }
  const handleKey = (event: KeyboardEvent) => {
    if (event.key === 'ArrowRight') onDay(Math.min(DAYS - 1, (day ?? -1) + 1))
    else if (event.key === 'ArrowLeft') onDay(Math.max(0, (day ?? DAYS) - 1))
    else if (event.key === 'Escape') onDay(null)
    else return
    event.preventDefault()
  }

  return (
    <div ref={box} className="chart">
      <svg
        width={width}
        height={HEIGHT}
        viewBox={`0 0 ${width} ${HEIGHT}`}
        role="img"
        aria-label={`Sample data. ${label} per day for ${series.length} variations over ${DAYS} days. Use the left and right arrow keys to read a day.`}
        tabIndex={0}
        onPointerMove={handlePointer}
        onPointerDown={handlePointer}
        onPointerLeave={(event) => event.pointerType === 'mouse' && onDay(null)}
        onKeyDown={handleKey}
        onBlur={() => onDay(null)}
      >
        {ticks.map((tick) => (
          <g key={tick}>
            <line className="grid" x1={MARGIN.left} x2={width - MARGIN.right} y1={y(tick)} y2={y(tick)} />
            <text className="axis" x={MARGIN.left - 10} y={y(tick)} dy="0.32em" textAnchor="end">
              {format(tick)}
            </text>
          </g>
        ))}
        {Array.from({ length: DAYS }, (_, index) => (
          <text
            className="axis"
            data-active={day === index}
            key={index}
            x={x(index)}
            y={HEIGHT - 10}
            textAnchor="middle"
          >
            {width < 480 ? index + 1 : `Day ${index + 1}`}
          </text>
        ))}
        {day !== null && (
          <line className="cursor" x1={x(day)} x2={x(day)} y1={MARGIN.top} y2={HEIGHT - MARGIN.bottom} />
        )}
        {series.map((item, index) => (
          <g key={item.id} data-v={item.id} data-winner={item.id === winner}>
            <polyline
              className="line"
              points={item.values.map((value, i) => `${x(i)},${y(value)}`).join(' ')}
            />
            {item.values.map((value, i) => (
              <circle key={i} className="dot" cx={x(i)} cy={y(value)} r={day === i ? 5 : 2.5} />
            ))}
            <text className="line-label" x={width - MARGIN.right + 14} y={labelY[index]} dy="0.32em">
              {item.letter}
            </text>
          </g>
        ))}
      </svg>
    </div>
  )
}

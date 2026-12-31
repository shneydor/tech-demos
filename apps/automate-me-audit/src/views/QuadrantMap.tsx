import {
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from 'react'
import type { SetToast, SharedProps } from '../App'
import { EmptyView, QuadrantTag, SourceTag } from '../components/ui'
import {
  centerOf,
  placeMarkers,
  quadrantAt,
  topValue,
  valueToY,
  X_SPLIT,
  Y_SPLIT,
} from '../lib/mapLayout'
import { explain, QUADRANT_INFO, scoreTask } from '../lib/rubric'
import { QUADRANTS, type Override, type Quadrant, type Task } from '../lib/types'

const PAD = 20
const RADIUS = 14
const LABELS_FROM = 600

type Drag = { id: string; startX: number; startY: number; left: number; top: number; moved: boolean }

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

export function QuadrantMap({
  tasks,
  updateTask,
  loadExample,
  setToast,
}: SharedProps & { setToast: SetToast }) {
  const plotRef = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  const [drag, setDrag] = useState<Drag | null>(null)
  const [selected, setSelected] = useState<string | null>(null)
  const hasTasks = tasks.length > 0

  useLayoutEffect(() => {
    const plot = plotRef.current
    if (!plot) return
    const observer = new ResizeObserver(() => setWidth(plot.clientWidth))
    observer.observe(plot)
    setWidth(plot.clientWidth)
    return () => observer.disconnect()
  }, [hasTasks])

  const wide = width >= LABELS_FROM
  const height = wide ? 580 : 440
  const toLeft = (x: number) => PAD + x * (width - 2 * PAD)
  const toTop = (y: number) => PAD + (1 - y) * (height - 2 * PAD)
  const lineX = toLeft(X_SPLIT)
  const lineY = toTop(Y_SPLIT)

  const scores = useMemo(() => new Map(tasks.map((task) => [task.id, scoreTask(task)])), [tasks])
  const top = topValue([...scores.values()].map((score) => score.value))

  const places = placeMarkers(
    tasks.map((task) => {
      const score = scores.get(task.id)!
      const x = task.override?.x ?? score.readiness / 100
      const y = task.override?.y ?? valueToY(score.value, top)
      return {
        id: task.id,
        x: toLeft(x),
        y: toTop(y),
        labelWidth: wide ? Math.min(task.name.length * 7.4 + 14, 210) : 0,
      }
    }),
    { width, height, radius: RADIUS, lineX, lineY },
    [
      { left: 0, top: 0, right: 150, bottom: wide ? 54 : 32 },
      { left: lineX, top: 0, right: lineX + 150, bottom: wide ? 54 : 32 },
      { left: 0, top: height - (wide ? 54 : 32), right: 150, bottom: height },
      { left: lineX, top: height - (wide ? 54 : 32), right: lineX + 150, bottom: height },
    ],
  )

  const move = (task: Task, override: Override) => {
    const { suggested, quadrant } = scores.get(task.id)!
    if (override.quadrant === quadrant && !task.override) return
    updateTask(task.id, ({ override: _previous, ...rest }) =>
      override.quadrant === suggested ? rest : { ...rest, override },
    )
    if (override.quadrant !== quadrant) {
      setToast({
        message: `Moved “${task.name}” to ${QUADRANT_INFO[override.quadrant].label}.`,
        undo: tasks,
      })
    }
  }

  const resetMove = (task: Task) =>
    updateTask(task.id, ({ override: _previous, ...rest }) => rest)

  const fractionAt = (left: number, topPx: number) => ({
    x: clamp((left - PAD) / (width - 2 * PAD), 0, 1),
    y: clamp(1 - (topPx - PAD) / (height - 2 * PAD), 0, 1),
  })

  const onPointerDown = (event: PointerEvent<HTMLButtonElement>, id: string) => {
    if (event.button !== 0) return
    event.currentTarget.setPointerCapture(event.pointerId)
    const place = places.find((item) => item.id === id)!
    setSelected(id)
    setDrag({
      id,
      startX: event.clientX - place.left,
      startY: event.clientY - place.top,
      left: place.left,
      top: place.top,
      moved: false,
    })
  }

  const onPointerMove = (event: PointerEvent) => {
    if (!drag) return
    const left = clamp(event.clientX - drag.startX, RADIUS, width - RADIUS)
    const topPx = clamp(event.clientY - drag.startY, RADIUS, height - RADIUS)
    const moved = drag.moved || Math.hypot(left - drag.left, topPx - drag.top) > 4
    if (moved) setDrag({ ...drag, left, top: topPx, moved })
  }

  const onPointerUp = () => {
    if (!drag) return
    const task = tasks.find((item) => item.id === drag.id)
    if (drag.moved && task) {
      const { x, y } = fractionAt(drag.left, drag.top)
      move(task, { quadrant: quadrantAt(x, y), x, y })
    }
    setDrag(null)
  }

  const onKeyDown = (event: KeyboardEvent, task: Task) => {
    const { quadrant } = scores.get(task.id)!
    let right = quadrant === 'automate' || quadrant === 'ignore'
    let upper = quadrant === 'automate' || quadrant === 'assist'
    if (event.key === 'ArrowLeft') right = false
    else if (event.key === 'ArrowRight') right = true
    else if (event.key === 'ArrowUp') upper = true
    else if (event.key === 'ArrowDown') upper = false
    else return
    event.preventDefault()
    move(task, centerOf(upper ? (right ? 'automate' : 'assist') : right ? 'ignore' : 'human'))
  }

  const target = drag?.moved
    ? (() => {
        const { x, y } = fractionAt(drag.left, drag.top)
        return quadrantAt(x, y)
      })()
    : null

  const movedTasks = tasks.filter((task) => task.override)
  const picked = tasks.find((task) => task.id === selected)

  const zones: Record<Quadrant, { left: number; top: number; width: number; height: number }> = {
    assist: { left: 0, top: 0, width: lineX, height: lineY },
    automate: { left: lineX, top: 0, width: width - lineX, height: lineY },
    human: { left: 0, top: lineY, width: lineX, height: height - lineY },
    ignore: { left: lineX, top: lineY, width: width - lineX, height: height - lineY },
  }

  return (
    <>
      <div className="intro">
        <h1>Three piles, and one to ignore</h1>
        <p>
          The carousel’s piles are agent alone, agent drafts and you check, and only you. We added
          “ignore” for tasks too small to set up. Drag anything the rubric got wrong.
        </p>
      </div>

      {!hasTasks ? (
        <EmptyView title="Nothing on the map yet" onExample={loadExample}>
          Add at least one task and it gets a place here.
        </EmptyView>
      ) : (
        <div className="map-grid">
          <div className="plot-wrap">
            <p className="axis-y" aria-hidden="true">
              Value: hours saved × frequency
            </p>
            <div className="plot" ref={plotRef} style={{ height }}>
              {width > 0 && (
                <>
                  {QUADRANTS.map((quadrant) => (
                    <div
                      key={quadrant}
                      className={`zone ${quadrant} ${target === quadrant ? 'is-target' : ''}`}
                      style={zones[quadrant]}
                    >
                      <p>
                        <strong>{QUADRANT_INFO[quadrant].label}</strong>
                        {wide && <span>{QUADRANT_INFO[quadrant].meaning}</span>}
                      </p>
                    </div>
                  ))}
                  {places.map((place) => {
                    const index = tasks.findIndex((task) => task.id === place.id)
                    const task = tasks[index]!
                    const score = scores.get(task.id)!
                    const dragging = drag?.id === task.id && drag.moved
                    return (
                      <button
                        key={task.id}
                        type="button"
                        className={[
                          'marker',
                          dragging && target ? target : score.quadrant,
                          place.flip && 'flip',
                          dragging && 'is-dragging',
                          task.override && 'is-moved',
                          selected === task.id && 'is-selected',
                        ]
                          .filter(Boolean)
                          .join(' ')}
                        style={{
                          left: dragging ? drag.left : place.left,
                          top: dragging ? drag.top : place.top,
                        }}
                        aria-label={`${index + 1}. ${task.name}, ${QUADRANT_INFO[score.quadrant].label}. Use arrow keys to move.`}
                        onPointerDown={(event) => onPointerDown(event, task.id)}
                        onPointerMove={onPointerMove}
                        onPointerUp={onPointerUp}
                        onPointerCancel={() => setDrag(null)}
                        onKeyDown={(event) => onKeyDown(event, task)}
                        onFocus={() => setSelected(task.id)}
                      >
                        <b>{index + 1}</b>
                        {wide && <span>{task.name}</span>}
                      </button>
                    )
                  })}
                </>
              )}
            </div>
            <div className="axis-x" aria-hidden="true">
              <span>0</span>
              <span className="axis-title">Readiness</span>
              <span>100</span>
            </div>
            <p className="hint">
              The lines sit at readiness 65 and value 1. Overlapping markers are nudged apart, so
              read exact numbers on Scores.
            </p>
          </div>

          <div className="map-side">
            <div className="picked" aria-live="polite">
              {picked ? (
                <>
                  <h2>
                    {picked.name} <SourceTag source={picked.source} />
                  </h2>
                  <p>{explain(picked)}</p>
                  <div className="row">
                    <a className="link" href={`#agents/${picked.id}`}>
                      Open blueprint
                    </a>
                    {picked.override && (
                      <button type="button" className="link" onClick={() => resetMove(picked)}>
                        Back to {QUADRANT_INFO[scores.get(picked.id)!.suggested].label}
                      </button>
                    )}
                  </div>
                </>
              ) : (
                <p>Pick a marker to see why it landed there.</p>
              )}
            </div>

            {QUADRANTS.map((quadrant) => {
              const members = tasks.filter((task) => scores.get(task.id)!.quadrant === quadrant)
              return (
                <section key={quadrant} className="pile">
                  <h3>
                    <QuadrantTag quadrant={quadrant} />
                    <span className="hint">{QUADRANT_INFO[quadrant].pile}</span>
                  </h3>
                  {members.length === 0 ? (
                    <p className="hint">No tasks here.</p>
                  ) : (
                    <ul>
                      {members.map((task) => (
                        <li key={task.id}>
                          <span className="mono">{tasks.indexOf(task) + 1}</span>
                          <span className="pile-name">{task.name}</span>
                          <select
                            aria-label={`Move ${task.name}`}
                            value={quadrant}
                            onChange={(event) =>
                              move(task, centerOf(event.target.value as Quadrant))
                            }
                          >
                            {QUADRANTS.map((option) => (
                              <option key={option} value={option}>
                                {QUADRANT_INFO[option].label}
                              </option>
                            ))}
                          </select>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              )
            })}

            <div className="row">
              <a className="btn primary" href="#agents">
                Get the blueprints
              </a>
              {movedTasks.length > 0 && (
                <button
                  type="button"
                  className="btn"
                  onClick={() => movedTasks.forEach(resetMove)}
                >
                  Undo all moves
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  )
}

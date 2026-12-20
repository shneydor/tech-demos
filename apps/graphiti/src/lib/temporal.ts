import { edges, episodes, type EntityEdge, type Episode } from '../data/story.ts'

/**
 * Event-time validity, matching Graphiti's window:
 * valid at T when valid_at <= T and (invalid_at is null or invalid_at > T).
 * On the change instant the old fact is already over and the new one counts.
 *
 * An invalid_at is hidden until the episode that set expired_at has been
 * played, so the graph only "knows" an end once that note has arrived.
 */

export type FactStatus = 'valid' | 'invalid' | 'pending'

export interface EdgeView {
  edge: EntityEdge
  status: FactStatus
  invalidAt: string | null
  expiredAt: string | null
  teacher: Episode | null
}

export function revealedIds(count: number): Set<string> {
  return new Set(episodes.slice(0, count).map((episode) => episode.uuid))
}

export function projectEdge(
  edge: EntityEdge,
  revealed: Set<string>,
  atMs: number,
): EdgeView | null {
  const origin = edge.episodes[0]
  if (!origin || !revealed.has(origin)) return null

  const teacher = edge.expired_at
    ? (episodes.find((episode) => episode.created_at === edge.expired_at) ?? null)
    : null
  const teacherKnown = teacher ? revealed.has(teacher.uuid) : false
  const invalidAt = teacherKnown ? edge.invalid_at : null
  const expiredAt = teacherKnown ? edge.expired_at : null
  const validMs = Date.parse(edge.valid_at)
  const invalidMs = invalidAt ? Date.parse(invalidAt) : null

  let status: FactStatus
  if (validMs > atMs) status = 'pending'
  else if (invalidMs !== null && invalidMs <= atMs) status = 'invalid'
  else status = 'valid'

  return {
    edge,
    status,
    invalidAt,
    expiredAt,
    teacher: teacherKnown ? teacher : null,
  }
}

export function projectEdges(revealed: Set<string>, atMs: number): EdgeView[] {
  return edges.flatMap((edge) => {
    const view = projectEdge(edge, revealed, atMs)
    return view ? [view] : []
  })
}

export function answerQuestion(
  edgeUuids: string[],
  revealed: Set<string>,
  atMs: number,
): { valid: EdgeView[]; invalid: EdgeView[]; pending: EdgeView[] } {
  const valid: EdgeView[] = []
  const invalid: EdgeView[] = []
  const pending: EdgeView[] = []
  for (const uuid of edgeUuids) {
    const edge = edges.find((item) => item.uuid === uuid)
    if (!edge) continue
    const view = projectEdge(edge, revealed, atMs)
    if (!view) continue
    if (view.status === 'valid') valid.push(view)
    else if (view.status === 'invalid') invalid.push(view)
    else pending.push(view)
  }
  return { valid, invalid, pending }
}

export interface TimelineStop {
  ms: number
  label: string
}

export function timelineStops(nowMs: number): TimelineStop[] {
  return [
    ...episodes.map((episode) => ({
      ms: Date.parse(episode.valid_at),
      label: episode.name,
    })),
    { ms: nowMs, label: 'Now' },
  ]
}

/** Map a 0–1000 slider position onto event time, with equal room between notes. */
export function sliderToTime(value: number, stops: TimelineStop[]): number {
  if (stops.length < 2) return stops[0]?.ms ?? 0
  const scaled = (Math.min(1000, Math.max(0, value)) / 1000) * (stops.length - 1)
  const index = Math.min(stops.length - 2, Math.floor(scaled))
  const span = stops[index + 1].ms - stops[index].ms
  const fraction = scaled - index
  return Math.round(stops[index].ms + span * fraction)
}

export function timeToSlider(ms: number, stops: TimelineStop[]): number {
  if (stops.length < 2) return 0
  for (let index = 0; index < stops.length - 1; index += 1) {
    const end = stops[index + 1].ms
    if (ms <= end || index === stops.length - 2) {
      const span = end - stops[index].ms
      const fraction = span === 0 ? 0 : (ms - stops[index].ms) / span
      const clamped = Math.min(1, Math.max(0, fraction))
      return ((index + clamped) / (stops.length - 1)) * 1000
    }
  }
  return 1000
}

export type SliceId = 'queue' | 'detail' | 'p1' | 'radio'

export type SliceStatus = 'locked' | 'ready' | 'building' | 'verified'

export type SliceCheck = {
  id: string
  label: string
  pass: boolean
}

export type SliceDef = {
  id: SliceId
  title: string
  outcome: string
  files: string[]
  checks: SliceCheck[]
}

export const SLICES: SliceDef[] = [
  {
    id: 'queue',
    title: 'Queue shell + empty state',
    outcome: 'The first screen is the live queue. An empty shift shows the quiet board.',
    files: ['src/queue/Queue.tsx', 'src/queue/empty.ts', 'src/data/incidents.ts'],
    checks: [
      { id: 'first', label: 'Home route renders the queue, not analytics', pass: true },
      { id: 'empty', label: 'Empty fixture shows “No open incidents. Radio check at :00.”', pass: true },
      { id: 'label', label: 'Banner still says example data', pass: true },
    ],
  },
  {
    id: 'detail',
    title: 'Incident detail + acknowledge',
    outcome: 'Selecting a card opens detail. Only the on-call lead can acknowledge.',
    files: ['src/queue/Detail.tsx', 'src/queue/ack.ts'],
    checks: [
      { id: 'open', label: 'Clicking NL-441 opens Dock 4 detail', pass: true },
      { id: 'lead', label: 'Acknowledge is lead-only; tech view is comment-only', pass: true },
      { id: 'dead', label: 'No leftover billing or chat buttons', pass: true },
    ],
  },
  {
    id: 'p1',
    title: 'P1 interrupt',
    outcome: 'A new P1 pins to the top and blocks the quiet board.',
    files: ['src/queue/P1Strip.tsx', 'src/queue/priority.ts'],
    checks: [
      { id: 'pin', label: 'P1 Dock 4 stays above P2 and P3', pass: true },
      { id: 'block', label: 'Quiet board cannot show while a P1 is open', pass: true },
      { id: 'spec', label: 'Matches SPEC.md first-screen and P1 lines', pass: true },
    ],
  },
  {
    id: 'radio',
    title: 'Radio-down fallback',
    outcome: 'Channel 3 down freezes assignments and shows the paper path.',
    files: ['src/queue/RadioDown.tsx', 'src/queue/freeze.ts'],
    checks: [
      { id: 'freeze', label: 'Assign is disabled while Crew D is silent', pass: true },
      { id: 'copy', label: 'Radio-down copy matches the mockup edge state', pass: true },
      { id: 'hide', label: 'Incident is not hidden until radio returns', pass: true },
    ],
  },
]

export const SLICE_ORDER: SliceId[] = SLICES.map((slice) => slice.id)

export function initialSliceStatus(): Record<SliceId, SliceStatus> {
  return {
    queue: 'ready',
    detail: 'locked',
    p1: 'locked',
    radio: 'locked',
  }
}

export function canBuild(status: Record<SliceId, SliceStatus>, id: SliceId): boolean {
  return status[id] === 'ready'
}

export function markBuilding(
  status: Record<SliceId, SliceStatus>,
  id: SliceId,
): Record<SliceId, SliceStatus> {
  if (!canBuild(status, id)) return status
  return { ...status, [id]: 'building' }
}

export function markVerified(
  status: Record<SliceId, SliceStatus>,
  id: SliceId,
): Record<SliceId, SliceStatus> {
  if (status[id] !== 'building' && status[id] !== 'verified') return status
  const next = { ...status, [id]: 'verified' as const }
  const index = SLICE_ORDER.indexOf(id)
  const following = SLICE_ORDER[index + 1]
  if (following && next[following] === 'locked') next[following] = 'ready'
  return next
}

export function reopenSlice(
  status: Record<SliceId, SliceStatus>,
  id: SliceId,
): Record<SliceId, SliceStatus> {
  if (status[id] !== 'verified') return status
  const next = { ...status, [id]: 'ready' as const }
  const index = SLICE_ORDER.indexOf(id)
  for (const later of SLICE_ORDER.slice(index + 1)) {
    next[later] = 'locked'
  }
  return next
}

export function verifiedCount(status: Record<SliceId, SliceStatus>): number {
  return SLICE_ORDER.filter((id) => status[id] === 'verified').length
}

export function allVerified(status: Record<SliceId, SliceStatus>): boolean {
  return verifiedCount(status) === SLICE_ORDER.length
}

export type DriftPhase = 'idle' | 'offered' | 'tangled' | 'patched' | 'restarted'

export type DriftState = {
  phase: DriftPhase
  score: number
  patches: number
  carried: string[]
}

export const LEARNED_CONSTRAINTS = [
  'Drop the analytics-first board. Compatibility with a screen that should never have shipped is not a requirement.',
  'Leave the AI copilot out. It was never in the interview.',
  'One queue. No dual models, no unused fallback flags.',
  'Keep queue-first, lead-ack P1, quiet empty, freeze on radio-down.',
]

export function initialDrift(): DriftState {
  return { phase: 'idle', score: 0, patches: 0, carried: [] }
}

export function offerDrift(state: DriftState): DriftState {
  if (state.phase !== 'idle') return state
  return { ...state, phase: 'offered' }
}

export function acceptSideRequest(state: DriftState): DriftState {
  if (state.phase !== 'offered' && state.phase !== 'idle') return state
  return { ...state, phase: 'tangled', score: 62, patches: 0 }
}

export function keepPatching(state: DriftState): DriftState {
  if (state.phase !== 'tangled' && state.phase !== 'patched') return state
  const patches = state.patches + 1
  return {
    ...state,
    phase: 'patched',
    patches,
    score: Math.min(98, 62 + patches * 12),
  }
}

export function throwOut(state: DriftState): DriftState {
  if (state.phase !== 'tangled' && state.phase !== 'patched' && state.phase !== 'offered') {
    return state
  }
  return {
    phase: 'restarted',
    score: 8,
    patches: 0,
    carried: LEARNED_CONSTRAINTS,
  }
}

export function driftLabel(score: number): string {
  if (score >= 80) return 'Tangled — restart'
  if (score >= 50) return 'Diverging'
  if (score >= 20) return 'Watch'
  return 'Clean'
}

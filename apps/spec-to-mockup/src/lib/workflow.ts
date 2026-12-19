export type SliceId = 'harness' | 'core' | 'escalate' | 'eval'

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
  pr: string
  files: string[]
  checks: SliceCheck[]
  evalScore: number
}

export const EVAL_THRESHOLD = 85

export const SLICES: SliceDef[] = [
  {
    id: 'harness',
    title: 'Starter repo + eval harness',
    outcome: 'Repo boots. The kickoff eval set can run, even before the agent is good.',
    pr: 'PR 12 · AI review: harness only',
    files: ['README.md', 'evals/kickoff.json', 'src/eval/run.ts'],
    checks: [
      { id: 'boot', label: 'Starter repo builds with a relative base path', pass: true },
      { id: 'set', label: 'Kickoff eval set loads 40 fictional tickets', pass: true },
      { id: 'label', label: 'Banner still says example data', pass: true },
    ],
    evalScore: 41,
  },
  {
    id: 'core',
    title: 'Core agent flow',
    outcome: 'Queue-first triage proposes a reply on high-confidence L1 tickets.',
    pr: 'PR 13 · AI review: core flow',
    files: ['src/queue/Queue.tsx', 'src/agent/propose.ts'],
    checks: [
      { id: 'queue', label: 'Home route renders the ticket queue, not analytics', pass: true },
      { id: 'propose', label: 'TW-204 gets a proposed rebook, not a billing action', pass: true },
      { id: 'users', label: 'Copy addresses dispatch teams, not end consumers', pass: true },
    ],
    evalScore: 74,
  },
  {
    id: 'escalate',
    title: 'Escalation and edge states',
    outcome: 'Low confidence escalates. Tool/data unavailable holds the ticket.',
    pr: 'PR 14 · AI review: handoff states',
    files: ['src/queue/Handoff.tsx', 'src/queue/ToolDown.tsx'],
    checks: [
      { id: 'handoff', label: 'TW-191 shows Escalate, not Approve', pass: true },
      { id: 'tool', label: 'TW-187 holds when TMS lookup is unavailable', pass: true },
      { id: 'empty', label: 'Empty queue shows the designed quiet board', pass: true },
    ],
    evalScore: 83,
  },
  {
    id: 'eval',
    title: 'Full eval run against threshold',
    outcome: 'Full kickoff set runs. Score must clear the signed 85% threshold.',
    pr: 'PR 15 · AI review: eval gate',
    files: ['evals/report.json', 'src/eval/gate.ts'],
    checks: [
      { id: 'run', label: 'Full set completes with no live model call in this replay', pass: true },
      { id: 'gate', label: 'Score 91% clears the 85% charter threshold', pass: true },
      { id: 'handoff', label: 'Handoff and tool-down cases stay in the scored set', pass: true },
    ],
    evalScore: 91,
  },
]

export const SLICE_ORDER: SliceId[] = SLICES.map((slice) => slice.id)

export function sliceById(id: SliceId): SliceDef {
  const slice = SLICES.find((item) => item.id === id)
  if (!slice) throw new Error(`unknown slice ${id}`)
  return slice
}

export function evalPasses(score: number, threshold = EVAL_THRESHOLD): boolean {
  return score >= threshold
}

export function initialSliceStatus(): Record<SliceId, SliceStatus> {
  return {
    harness: 'ready',
    core: 'locked',
    escalate: 'locked',
    eval: 'locked',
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

export function latestEvalScore(status: Record<SliceId, SliceStatus>): number | null {
  for (const id of [...SLICE_ORDER].reverse()) {
    if (status[id] === 'verified') return sliceById(id).evalScore
  }
  return null
}

export type DriftPhase = 'idle' | 'offered' | 'tangled' | 'patched' | 'restarted'

export type DriftState = {
  phase: DriftPhase
  score: number
  patches: number
  carried: string[]
  roadmap: string[]
}

export const LEARNED_CONSTRAINTS = [
  'Drop the analytics dashboard. Compatibility with a screen that should never have shipped is not a requirement.',
  'Keep billing automation off the Day 1 demo.',
  'Keep human-escalate and tool-unavailable states.',
  'Queue-first, dispatch users, 85% eval threshold.',
]

export const ROADMAP_ITEM =
  'Billing automation — parked on the 12-month Production Roadmap. Owner: Mara Chen, CTO.'

export function initialDrift(): DriftState {
  return { phase: 'idle', score: 0, patches: 0, carried: [], roadmap: [] }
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
    roadmap: [ROADMAP_ITEM],
  }
}

export function driftLabel(score: number): string {
  if (score >= 80) return 'Tangled — restart'
  if (score >= 50) return 'Diverging'
  if (score >= 20) return 'Watch'
  return 'Clean'
}

import type { Frequency, Quadrant, Task, TaskInput } from './types'

export const READINESS_LINE = 65
export const READINESS_FLOOR = 30
export const VALUE_LINE = 1

export const WEIGHTS = {
  rules: 45,
  judgment: 35,
  repetition: 10,
  inputs: 5,
  tools: 5,
} as const
export type Criterion = keyof typeof WEIGHTS

export const FREQUENCY: Record<
  Frequency,
  { label: string; repetition: number; weight: number }
> = {
  daily: { label: 'Daily', repetition: 10, weight: 1.5 },
  several: { label: 'A few times a week', repetition: 8, weight: 1.25 },
  weekly: { label: 'Weekly', repetition: 6, weight: 1 },
  biweekly: { label: 'Every two weeks', repetition: 4, weight: 0.8 },
  monthly: { label: 'Monthly', repetition: 2, weight: 0.6 },
  ondemand: { label: 'On demand', repetition: 3, weight: 0.9 },
}

export const QUADRANT_INFO: Record<
  Quadrant,
  { label: string; pile: string; meaning: string }
> = {
  automate: {
    label: 'Automate now',
    pile: 'agent alone',
    meaning: 'Ready, and worth the setup.',
  },
  assist: {
    label: 'Assist with AI',
    pile: 'agent drafts, you check',
    meaning: 'Worth it, but you check the draft.',
  },
  human: {
    label: 'Keep human',
    pile: 'only you',
    meaning: 'Needs your judgment.',
  },
  ignore: {
    label: 'Ignore',
    pile: 'not in the carousel',
    meaning: 'Ready, but too little time to save.',
  },
}

export type Score = {
  parts: Record<Criterion, number>
  readiness: number
  hoursSaved: number
  frequencyWeight: number
  value: number
  /** What the rubric alone says. */
  suggested: Quadrant
  /** The rubric's answer unless the user moved the task. */
  quadrant: Quadrant
  overridden: boolean
}

const round = (value: number, places: number) => {
  const factor = 10 ** places
  return Math.round((value + Number.EPSILON) * factor) / factor
}

export const round1 = (value: number) => round(value, 1)
export const round2 = (value: number) => round(value, 2)

export function scoreParts(task: TaskInput): Record<Criterion, number> {
  return {
    rules: ((task.ruleBased - 1) / 4) * WEIGHTS.rules,
    judgment: ((5 - task.judgment) / 4) * WEIGHTS.judgment,
    repetition: FREQUENCY[task.frequency].repetition,
    inputs: task.inputs.trim() ? WEIGHTS.inputs : 0,
    tools: task.tools.trim() ? WEIGHTS.tools : 0,
  }
}

export function assignQuadrant(readiness: number, value: number): Quadrant {
  if (value >= VALUE_LINE) {
    return readiness >= READINESS_LINE ? 'automate' : 'assist'
  }
  return readiness >= READINESS_LINE ? 'ignore' : 'human'
}

export function scoreTask(task: Task): Score {
  const parts = scoreParts(task)
  const readiness = Math.round(
    parts.rules + parts.judgment + parts.repetition + parts.inputs + parts.tools,
  )
  const hoursSaved =
    readiness < READINESS_FLOOR
      ? 0
      : round2(task.hoursPerWeek * (readiness / 100))
  const frequencyWeight = FREQUENCY[task.frequency].weight
  const value = round2(hoursSaved * frequencyWeight)
  const suggested = assignQuadrant(readiness, value)
  return {
    parts,
    readiness,
    hoursSaved,
    frequencyWeight,
    value,
    suggested,
    quadrant: task.override?.quadrant ?? suggested,
    overridden: task.override !== undefined,
  }
}

export function explain(task: Task): string {
  const { readiness, value, suggested } = scoreTask(task)
  if (readiness < READINESS_FLOOR) {
    return `Readiness ${readiness} is below ${READINESS_FLOOR}, so no hours count as saved.`
  }
  const ready = readiness >= READINESS_LINE
  const worth = value >= VALUE_LINE
  const reasons: Record<Quadrant, string> = {
    automate: 'an agent could likely do this alone and it is worth setting up',
    assist: 'worth handing over the draft, not the final call',
    human: 'not ready enough, and little time to win back',
    ignore: 'an agent could do it, but it would save too little to set up yet',
  }
  return `Readiness ${readiness} (${ready ? 'at or over' : 'under'} ${READINESS_LINE}), value ${value} (${worth ? 'at or over' : 'under'} ${VALUE_LINE}): ${reasons[suggested]}.`
}

import { FREQUENCY, round2, scoreTask, type Score } from './rubric'
import type { Quadrant, Task } from './types'

export const MONTH_SLOTS = 3

export type PlanItem = {
  task: Task
  score: Score
  quadrant: Quadrant
  /** Estimated hours/week back. */
  hours: number
  value: number
}

export type Roadmap = {
  week: PlanItem[]
  month: PlanItem[]
  later: PlanItem[]
  offPlan: PlanItem[]
  totalHours: number
  reclaimable: number
  hoursByQuadrant: Record<Quadrant, number>
}

/**
 * A task the user moved onto the plan counts at its plain readiness share, even
 * below the floor that zeroes the rubric's own estimate.
 */
export function planItem(task: Task): PlanItem {
  const score = scoreTask(task)
  const onPlan = score.quadrant === 'automate' || score.quadrant === 'assist'
  const hours = onPlan
    ? round2(task.hoursPerWeek * (score.readiness / 100))
    : 0
  return {
    task,
    score,
    quadrant: score.quadrant,
    hours,
    value: round2(hours * FREQUENCY[task.frequency].weight),
  }
}

export function byValue(a: PlanItem, b: PlanItem): number {
  return (
    b.value - a.value ||
    FREQUENCY[b.task.frequency].repetition -
      FREQUENCY[a.task.frequency].repetition ||
    b.score.readiness - a.score.readiness ||
    a.task.name.localeCompare(b.task.name)
  )
}

export function buildRoadmap(tasks: Task[]): Roadmap {
  const items = tasks.map(planItem)
  const onPlan = items
    .filter((item) => item.quadrant === 'automate' || item.quadrant === 'assist')
    .sort(byValue)
  const first =
    onPlan.find((item) => item.quadrant === 'automate') ?? onPlan[0]
  const rest = onPlan.filter((item) => item !== first)

  const hoursByQuadrant: Record<Quadrant, number> = {
    automate: 0,
    assist: 0,
    human: 0,
    ignore: 0,
  }
  for (const item of items) {
    hoursByQuadrant[item.quadrant] = round2(
      hoursByQuadrant[item.quadrant] + item.task.hoursPerWeek,
    )
  }

  return {
    week: first ? [first] : [],
    month: rest.slice(0, MONTH_SLOTS),
    later: rest.slice(MONTH_SLOTS),
    offPlan: items
      .filter((item) => item.quadrant === 'human' || item.quadrant === 'ignore')
      .sort((a, b) => b.task.hoursPerWeek - a.task.hoursPerWeek),
    totalHours: round2(items.reduce((sum, i) => sum + i.task.hoursPerWeek, 0)),
    reclaimable: round2(onPlan.reduce((sum, i) => sum + i.hours, 0)),
    hoursByQuadrant,
  }
}

export const sumHours = (items: PlanItem[]) =>
  round2(items.reduce((sum, item) => sum + item.hours, 0))

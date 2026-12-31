import {
  FREQUENCIES,
  PATTERNS,
  QUADRANTS,
  type Level,
  type Override,
  type Source,
  type Task,
} from './types'

export const STORAGE_KEY = 'automate-me-audit:v1'
export const MAX_HOURS = 80

const oneOf = <T extends string>(list: readonly T[], value: unknown): T | undefined =>
  list.find((item) => item === value)

const isLevel = (value: unknown): value is Level =>
  typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 5

const isFraction = (value: unknown): value is number =>
  typeof value === 'number' && value >= 0 && value <= 1

function parseOverride(raw: unknown): Override | undefined {
  if (typeof raw !== 'object' || raw === null) return undefined
  const { quadrant, x, y } = raw as Record<string, unknown>
  const known = oneOf(QUADRANTS, quadrant)
  return known && isFraction(x) && isFraction(y)
    ? { quadrant: known, x, y }
    : undefined
}

function parseTask(raw: unknown): Task | undefined {
  if (typeof raw !== 'object' || raw === null) return undefined
  const r = raw as Record<string, unknown>
  const frequency = oneOf(FREQUENCIES, r.frequency)
  if (
    typeof r.id !== 'string' ||
    typeof r.name !== 'string' ||
    !r.name.trim() ||
    typeof r.hoursPerWeek !== 'number' ||
    !(r.hoursPerWeek > 0 && r.hoursPerWeek <= MAX_HOURS) ||
    !frequency ||
    !isLevel(r.judgment) ||
    !isLevel(r.ruleBased)
  ) {
    return undefined
  }
  const task: Task = {
    id: r.id,
    name: r.name,
    hoursPerWeek: r.hoursPerWeek,
    frequency,
    inputs: typeof r.inputs === 'string' ? r.inputs : '',
    tools: typeof r.tools === 'string' ? r.tools : '',
    judgment: r.judgment,
    ruleBased: r.ruleBased,
    source: oneOf<Source>(['user', 'template', 'example'], r.source) ?? 'user',
  }
  const pattern = oneOf(PATTERNS, r.pattern)
  if (pattern) task.pattern = pattern
  const override = parseOverride(r.override)
  if (override) task.override = override
  return task
}

export const serialize = (tasks: Task[]) => JSON.stringify({ version: 1, tasks })

/** Drops anything malformed instead of failing the whole load. */
export function deserialize(text: string | null): Task[] {
  if (!text) return []
  try {
    const data = JSON.parse(text) as { version?: unknown; tasks?: unknown }
    if (data?.version !== 1 || !Array.isArray(data.tasks)) return []
    return data.tasks.map(parseTask).filter((task) => task !== undefined)
  } catch {
    return []
  }
}

export function loadTasks(): Task[] {
  try {
    return deserialize(localStorage.getItem(STORAGE_KEY))
  } catch {
    return []
  }
}

export function saveTasks(tasks: Task[]): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, serialize(tasks))
    return true
  } catch {
    return false
  }
}

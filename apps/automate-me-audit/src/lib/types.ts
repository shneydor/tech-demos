export const FREQUENCIES = [
  'daily',
  'several',
  'weekly',
  'biweekly',
  'monthly',
  'ondemand',
] as const
export type Frequency = (typeof FREQUENCIES)[number]

export const QUADRANTS = ['automate', 'assist', 'human', 'ignore'] as const
export type Quadrant = (typeof QUADRANTS)[number]

export const PATTERNS = [
  'report',
  'message',
  'research',
  'diagram',
  'code',
  'questionnaire',
  'environment',
  'estimate',
  'notes',
  'chase',
  'slides',
  'live',
  'generic',
] as const
export type Pattern = (typeof PATTERNS)[number]

export type Level = 1 | 2 | 3 | 4 | 5

/** Where the numbers came from, so nothing invented is shown as the user's own. */
export type Source = 'user' | 'template' | 'example'

/** A manual placement on the map. x and y are 0-1 plot fractions, y measured from the bottom. */
export type Override = { quadrant: Quadrant; x: number; y: number }

export type TaskInput = {
  name: string
  hoursPerWeek: number
  frequency: Frequency
  inputs: string
  tools: string
  judgment: Level
  ruleBased: Level
}

export type Task = TaskInput & {
  id: string
  source: Source
  pattern?: Pattern
  override?: Override
}

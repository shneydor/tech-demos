import type { Task } from './types'

/** Fixture for the unit tests. */
export const makeTask = (over: Partial<Task> = {}): Task => ({
  id: over.name ?? 'id',
  name: 'Task',
  hoursPerWeek: 2,
  frequency: 'weekly',
  inputs: 'a sheet',
  tools: 'docs',
  judgment: 3,
  ruleBased: 3,
  source: 'user',
  ...over,
})

import type { Task, TaskInput } from './types'

export const SOURCE_URL =
  'https://x.com/gregisenberg/status/2137555778240499999'

export const EXAMPLE_NAME = 'Solutions Architect / Forward Deployed Engineer week'

/** Invented for the demo. Not measured from anyone's calendar. */
export const EXAMPLE_WEEK: TaskInput[] = [
  {
    name: 'Discovery call prep',
    hoursPerWeek: 3,
    frequency: 'several',
    inputs: 'CRM notes, the account website, the last call summary',
    tools: 'CRM, web search, docs',
    judgment: 3,
    ruleBased: 3,
  },
  {
    name: 'Architecture diagrams',
    hoursPerWeek: 4,
    frequency: 'weekly',
    inputs: 'Requirements doc, reference architectures',
    tools: 'Diagram tool, docs',
    judgment: 4,
    ruleBased: 2,
  },
  {
    name: 'POC scaffolding',
    hoursPerWeek: 5,
    frequency: 'weekly',
    inputs: 'POC brief, starter repo, API docs',
    tools: 'Code editor, Git, cloud sandbox',
    judgment: 3,
    ruleBased: 3,
  },
  {
    name: 'Customer follow-up emails',
    hoursPerWeek: 3,
    frequency: 'daily',
    inputs: 'Call notes, open action items',
    tools: 'Email, CRM',
    judgment: 3,
    ruleBased: 3,
  },
  {
    name: 'RFP answers',
    hoursPerWeek: 3,
    frequency: 'biweekly',
    inputs: 'The RFP file, approved answer library, security docs',
    tools: 'Spreadsheet, docs',
    judgment: 3,
    ruleBased: 3,
  },
  {
    name: 'Demo environment resets',
    hoursPerWeek: 2,
    frequency: 'several',
    inputs: 'Reset runbook, demo calendar',
    tools: 'Cloud console, scripts',
    judgment: 1,
    ruleBased: 5,
  },
  {
    name: 'Internal status updates',
    hoursPerWeek: 1.5,
    frequency: 'weekly',
    inputs: 'Ticket board, CRM stage changes, last update',
    tools: 'Ticket tracker, team chat',
    judgment: 2,
    ruleBased: 4,
  },
  {
    name: 'Cost estimates',
    hoursPerWeek: 1,
    frequency: 'biweekly',
    inputs: 'Sizing sheet, public price list',
    tools: 'Spreadsheet, pricing calculator',
    judgment: 2,
    ruleBased: 4,
  },
  {
    name: 'Live discovery calls',
    hoursPerWeek: 5,
    frequency: 'several',
    inputs: 'Prep brief, agenda',
    tools: 'Video calls',
    judgment: 5,
    ruleBased: 1,
  },
]

/** Starting values only. The UI asks people to edit them. */
export const TEMPLATES: TaskInput[] = [
  {
    name: 'Sort my inbox',
    hoursPerWeek: 2.5,
    frequency: 'daily',
    inputs: 'New email, my priority rules',
    tools: 'Email',
    judgment: 2,
    ruleBased: 4,
  },
  {
    name: 'Weekly report',
    hoursPerWeek: 3,
    frequency: 'weekly',
    inputs: 'The numbers sheet, last week’s report',
    tools: 'Spreadsheet, docs',
    judgment: 2,
    ruleBased: 4,
  },
  {
    name: 'Write up call notes',
    hoursPerWeek: 2,
    frequency: 'several',
    inputs: 'Call transcript, attendee list',
    tools: 'Meeting recorder, docs',
    judgment: 2,
    ruleBased: 4,
  },
  {
    name: 'Chase people for updates',
    hoursPerWeek: 1,
    frequency: 'several',
    inputs: 'Open items list, owners, due dates',
    tools: 'Team chat, task tracker',
    judgment: 2,
    ruleBased: 4,
  },
  {
    name: 'Build slides',
    hoursPerWeek: 3,
    frequency: 'weekly',
    inputs: 'Talking points, slide template, data',
    tools: 'Slides',
    judgment: 4,
    ruleBased: 2,
  },
  {
    name: 'Answer repeat questions in chat',
    hoursPerWeek: 2,
    frequency: 'daily',
    inputs: 'Past answers, internal docs',
    tools: 'Team chat, docs',
    judgment: 3,
    ruleBased: 3,
  },
  {
    name: '1:1s with the team',
    hoursPerWeek: 3,
    frequency: 'weekly',
    inputs: '',
    tools: 'Video calls',
    judgment: 5,
    ruleBased: 1,
  },
]

export const newId = () =>
  `t-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`

export const fromExample = (input: TaskInput): Task => ({
  ...input,
  id: newId(),
  source: 'example',
})

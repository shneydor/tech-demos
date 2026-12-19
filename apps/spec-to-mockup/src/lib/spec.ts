export type FirstScreen = 'queue' | 'analytics' | 'map'
export type P1Ack = 'lead' | 'any' | 'auto'
export type EmptyQueue = 'quiet' | 'celebrate' | 'keep-last'
export type RadioDown = 'freeze' | 'paper' | 'hide'

export type Answers = {
  firstScreen: FirstScreen | null
  p1Ack: P1Ack | null
  emptyQueue: EmptyQueue | null
  radioDown: RadioDown | null
}

export type QuestionId = keyof Answers

export type Choice<T extends string> = {
  id: T
  label: string
  specLine: string
}

export type Question<T extends string> = {
  id: QuestionId
  prompt: string
  why: string
  choices: Choice<T>[]
}

export const EMPTY_ANSWERS: Answers = {
  firstScreen: null,
  p1Ack: null,
  emptyQueue: null,
  radioDown: null,
}

export const QUESTIONS: [
  Question<FirstScreen>,
  Question<P1Ack>,
  Question<EmptyQueue>,
  Question<RadioDown>,
] = [
  {
    id: 'firstScreen',
    prompt: 'What is the first screen an on-call lead sees?',
    why: 'A thin prompt lets the model open on whatever looks impressive. The first screen is the product.',
    choices: [
      {
        id: 'queue',
        label: 'Live incident queue',
        specLine: 'The first screen is the live incident queue. Analytics stay off the home board.',
      },
      {
        id: 'analytics',
        label: 'Shift analytics wall',
        specLine: 'The first screen is a shift analytics wall. The queue is a secondary tab.',
      },
      {
        id: 'map',
        label: 'Yard map',
        specLine: 'The first screen is a yard map. Incidents appear as pins, not a ranked queue.',
      },
    ],
  },
  {
    id: 'p1Ack',
    prompt: 'Who may acknowledge a P1?',
    why: 'If this stays vague, the one-shot invents auto-assign and a copilot that “handles it”.',
    choices: [
      {
        id: 'lead',
        label: 'On-call lead only',
        specLine: 'Only the on-call lead may acknowledge a P1. Field techs can comment, not close.',
      },
      {
        id: 'any',
        label: 'Any field tech',
        specLine: 'Any field tech on shift may acknowledge a P1.',
      },
      {
        id: 'auto',
        label: 'Auto-assign the nearest crew',
        specLine: 'A P1 auto-assigns the nearest crew. No human acknowledge step.',
      },
    ],
  },
  {
    id: 'emptyQueue',
    prompt: 'What does an empty queue look like?',
    why: 'One-shots skip empty states. The quiet board is a designed screen, not a missing list.',
    choices: [
      {
        id: 'quiet',
        label: 'Quiet board, next radio check',
        specLine: 'An empty queue shows a quiet board and the next radio check. No celebration.',
      },
      {
        id: 'celebrate',
        label: 'All-clear celebration',
        specLine: 'An empty queue shows an all-clear celebration and a shift score.',
      },
      {
        id: 'keep-last',
        label: 'Keep last shift’s cards',
        specLine: 'An empty queue keeps the last shift’s cards on screen, greyed out.',
      },
    ],
  },
  {
    id: 'radioDown',
    prompt: 'A crew goes radio-silent. What must the desk do?',
    why: 'This is the edge the mockup has to click through before any slice is built.',
    choices: [
      {
        id: 'freeze',
        label: 'Freeze assignments, raise P1',
        specLine: 'Radio-down freezes new assignments and raises a P1 until the crew answers.',
      },
      {
        id: 'paper',
        label: 'Paper fallback checklist',
        specLine: 'Radio-down opens a paper fallback checklist and keeps the queue live.',
      },
      {
        id: 'hide',
        label: 'Hide until radio returns',
        specLine: 'Radio-down hides the incident until the channel returns.',
      },
    ],
  },
]

export const RECOMMENDED: Answers = {
  firstScreen: 'queue',
  p1Ack: 'lead',
  emptyQueue: 'quiet',
  radioDown: 'freeze',
}

export function answeredCount(answers: Answers): number {
  return QUESTIONS.filter((question) => answers[question.id] !== null).length
}

export function interviewComplete(answers: Answers): boolean {
  return answeredCount(answers) === QUESTIONS.length
}

function lineFor<T extends string>(question: Question<T>, value: T | null): string {
  if (value === null) return `OPEN — ${question.prompt}`
  const choice = question.choices.find((item) => item.id === value)
  return choice ? choice.specLine : `OPEN — ${question.prompt}`
}

export function renderSpec(answers: Answers, version: 1 | 2 = 1): string {
  const open = QUESTIONS.length - answeredCount(answers)
  const status =
    version === 2
      ? 'v2 — restarted after drift. Constraints carried from the tangled branch.'
      : open === 0
        ? 'interview complete'
        : `interview in progress — ${open} open`

  const carried =
    version === 2
      ? [
          '',
          '## Carried constraints',
          '- Do not keep the analytics-first board “for compatibility”.',
          '- Do not add an AI copilot. It was never in the interview.',
          '- Do not leave dual queues or unused fallback flags.',
          '- Queue-first, lead-ack P1, quiet empty, freeze on radio-down.',
        ]
      : []

  return [
    '# Northline incident desk',
    `Status: ${status}`,
    'Example project. Not a live ops tool.',
    '',
    '## Prompt',
    'Build an incident triage dashboard for field ops.',
    '',
    '## First screen',
    lineFor(QUESTIONS[0], answers.firstScreen),
    '',
    '## P1 acknowledge',
    lineFor(QUESTIONS[1], answers.p1Ack),
    '',
    '## Empty queue',
    lineFor(QUESTIONS[2], answers.emptyQueue),
    '',
    '## Radio-down',
    lineFor(QUESTIONS[3], answers.radioDown),
    ...carried,
    '',
    '## Out of scope',
    '- Billing, team chat, and a shift score.',
    '- Auto-closing incidents.',
    '',
  ].join('\n')
}

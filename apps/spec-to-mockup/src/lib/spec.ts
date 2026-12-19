export type PrimaryUsers = 'dispatch' | 'end-customer' | 'tidewell-support'
export type FirstScreen = 'queue' | 'analytics' | 'chat'
export type Boundary = 'escalate-low' | 'always-human' | 'fully-auto'
export type SuccessMetric = 'handle-time' | 'csat' | 'deflection'
export type EvalThreshold = 't85' | 't70' | 'none'

export type Answers = {
  primaryUsers: PrimaryUsers | null
  firstScreen: FirstScreen | null
  boundary: Boundary | null
  successMetric: SuccessMetric | null
  evalThreshold: EvalThreshold | null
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
  primaryUsers: null,
  firstScreen: null,
  boundary: null,
  successMetric: null,
  evalThreshold: null,
}

export const QUESTIONS: [
  Question<PrimaryUsers>,
  Question<FirstScreen>,
  Question<Boundary>,
  Question<SuccessMetric>,
  Question<EvalThreshold>,
] = [
  {
    id: 'primaryUsers',
    prompt: 'Who are the primary users of the Day 1 agent?',
    why: 'The board named several AI ideas. Day 1 needs one user, or the one-shot builds a platform.',
    choices: [
      {
        id: 'dispatch',
        label: 'Customer dispatch teams',
        specLine: 'Primary users are Tidewell customers’ dispatch teams, not end consumers.',
      },
      {
        id: 'end-customer',
        label: 'Shipper end customers',
        specLine: 'Primary users are shipper end customers asking where a load is.',
      },
      {
        id: 'tidewell-support',
        label: 'Tidewell internal support',
        specLine: 'Primary users are Tidewell’s own support desk.',
      },
    ],
  },
  {
    id: 'firstScreen',
    prompt: 'What is the first screen a dispatcher sees?',
    why: 'A thin prompt opens on whatever looks like a demo. The first screen is the product.',
    choices: [
      {
        id: 'queue',
        label: 'Live ticket queue',
        specLine: 'The first screen is the live ticket queue. Analytics stay off the home board.',
      },
      {
        id: 'analytics',
        label: 'Support analytics wall',
        specLine: 'The first screen is a support analytics wall. The queue is a secondary tab.',
      },
      {
        id: 'chat',
        label: 'Open chat composer',
        specLine: 'The first screen is an open chat composer with no queue.',
      },
    ],
  },
  {
    id: 'boundary',
    prompt: 'When must the agent stop and escalate to a human?',
    why: 'Without a boundary the one-shot invents full autonomy and skips handoff.',
    choices: [
      {
        id: 'escalate-low',
        label: 'Escalate below the confidence line',
        specLine:
          'The agent may propose a reply above the confidence line. Below it, escalate to a human dispatcher.',
      },
      {
        id: 'always-human',
        label: 'Human approves every reply',
        specLine: 'A human dispatcher approves every reply. The agent never sends alone.',
      },
      {
        id: 'fully-auto',
        label: 'Fully autonomous, no escalate',
        specLine: 'The agent replies on every ticket. No human-escalate state.',
      },
    ],
  },
  {
    id: 'successMetric',
    prompt: 'What success metric does the sponsor sign?',
    why: 'Kickoff needs one metric. Extra scores become dashboard chrome.',
    choices: [
      {
        id: 'handle-time',
        label: 'Median handle time on L1 tickets',
        specLine: 'Success metric: median handle time on L1 dispatch tickets.',
      },
      {
        id: 'csat',
        label: 'Dispatcher CSAT',
        specLine: 'Success metric: dispatcher CSAT after a handled ticket.',
      },
      {
        id: 'deflection',
        label: 'Ticket deflection rate',
        specLine: 'Success metric: share of L1 tickets closed without a human.',
      },
    ],
  },
  {
    id: 'evalThreshold',
    prompt: 'What kickoff eval pass threshold goes in the charter?',
    why: 'No threshold means no evals. The joint build days need a number the sponsor signed.',
    choices: [
      {
        id: 't85',
        label: '85% on the kickoff eval set',
        specLine: 'Kickoff eval pass threshold: 85% on the agreed support-triage set.',
      },
      {
        id: 't70',
        label: '70% on the kickoff eval set',
        specLine: 'Kickoff eval pass threshold: 70% on the agreed support-triage set.',
      },
      {
        id: 'none',
        label: 'No numeric threshold yet',
        specLine: 'No numeric eval threshold. Demo success is a walkthrough only.',
      },
    ],
  },
]

export const RECOMMENDED: Answers = {
  primaryUsers: 'dispatch',
  firstScreen: 'queue',
  boundary: 'escalate-low',
  successMetric: 'handle-time',
  evalThreshold: 't85',
}

export function answeredCount(answers: Answers): number {
  return QUESTIONS.filter((question) => answers[question.id] !== null).length
}

export function interviewComplete(answers: Answers): boolean {
  return answeredCount(answers) === QUESTIONS.length
}

export function thresholdPercent(answers: Answers): number {
  if (answers.evalThreshold === 't70') return 70
  if (answers.evalThreshold === 'none') return 0
  return 85
}

function lineFor<T extends string>(question: Question<T>, value: T | null): string {
  if (value === null) return `OPEN — ${question.prompt}`
  const choice = question.choices.find((item) => item.id === value)
  return choice ? choice.specLine : `OPEN — ${question.prompt}`
}

export function renderSpec(answers: Answers, version: 1 | 2 = 1): string {
  const open = QUESTIONS.length - answeredCount(answers)
  const signed = interviewComplete(answers)
  const status =
    version === 2
      ? 'v2 — restarted after drift. Constraints carried from the tangled branch.'
      : signed
        ? 'signed — Mara Chen, CTO, Day 1'
        : `interview in progress — ${open} open`

  const carried =
    version === 2
      ? [
          '',
          '## Carried constraints',
          '- Do not keep the analytics dashboard “for compatibility”.',
          '- Do not add billing automation to the Day 1 demo.',
          '- Keep the human-escalate and tool-unavailable states.',
          '- Queue-first, dispatch users, 85% eval threshold.',
          '',
          '## Production Roadmap',
          '- Billing automation is parked here. Owner: Mara Chen, CTO. Not in the Day 1 demo.',
        ]
      : []

  return [
    '# Tidewell Agentic Charter',
    `Status: ${status}`,
    'Fictional ACP FDE engagement. Example data only.',
    '',
    '## Day 1 use case',
    'Support-triage agent for Tidewell customers’ dispatch teams.',
    '',
    '## Prompt that is not enough',
    'Build a support agent for Tidewell.',
    '',
    '## Primary users',
    lineFor(QUESTIONS[0], answers.primaryUsers),
    '',
    '## First screen',
    lineFor(QUESTIONS[1], answers.firstScreen),
    '',
    '## Autonomous vs human-escalate',
    lineFor(QUESTIONS[2], answers.boundary),
    '',
    '## Success metric',
    lineFor(QUESTIONS[3], answers.successMetric),
    '',
    '## Kickoff eval pass threshold',
    lineFor(QUESTIONS[4], answers.evalThreshold),
    ...carried,
    '',
    '## Out of scope for Day 1',
    '- Billing automation, a billing copilot, and a support analytics wall.',
    '- Fully autonomous replies with no handoff.',
    '',
  ].join('\n')
}

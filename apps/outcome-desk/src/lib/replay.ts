/** Illustrative script for the outcome-desk replay. Not a measurement of a model. */

export const YARDSTICK_HOURS_PER_10_MIN = 10
export const BAR_MAX_RATE = 16
export const CHAT_TURN_MINUTES = 2
export const HANDOFF_MINUTES = 1.5

export const JUDGMENT_MINUTES = {
  approve: 0.5,
  reject: 0.5,
  change: 1,
} as const

export type Choice = keyof typeof JUDGMENT_MINUTES

export const PREFILLED_OUTCOME = "Prep me for Thursday's customer meeting."

export const SOURCE_URL =
  'https://www.windowslatest.com/2026/12/15/well-laugh-at-the-idea-of-prompts-a-top-microsoft-exec-wants-ai-to-do-10-hours-of-work-for-every-10-minutes-you-spend-with-it/'

export const SOURCE_LABEL = 'Windows Latest, Dec 15, 2026'

export function round1(n: number): number {
  return Math.round(n * 10) / 10
}

export function workHours(minutes: number): number {
  return minutes / 60
}

/** Rate from the numbers the meter displays, so the label matches the screen. */
export function hoursPerTenMinutes(workHoursValue: number, humanMinutes: number): number | null {
  const mins = round1(humanMinutes)
  const hours = round1(workHoursValue)
  if (mins <= 0) return null
  return round1((hours / mins) * YARDSTICK_HOURS_PER_10_MIN)
}

export function barPercent(rate: number | null): number {
  if (rate == null || rate <= 0) return 0
  return Math.min(100, (rate / BAR_MAX_RATE) * 100)
}

export const YARDSTICK_TICK_PERCENT = (YARDSTICK_HOURS_PER_10_MIN / BAR_MAX_RATE) * 100

export function formatMinutes(minutes: number): string {
  const rounded = round1(minutes)
  return Number.isInteger(rounded) ? `${rounded.toFixed(0)} min` : `${rounded.toFixed(1)} min`
}

export function formatHours(hours: number): string {
  return `${round1(hours).toFixed(1)} h`
}

export function formatRate(rate: number | null): string {
  if (rate == null) return '—'
  return `${rate.toFixed(1)} h / 10 min`
}

export type ChatTurn = {
  suggestion: string
  reply: string
  workMinutes: number
}

export const CHAT_TURNS: readonly ChatTurn[] = [
  {
    suggestion: "Prep me for Thursday's customer meeting.",
    reply:
      "I can start once I know the room. Which customer, how long is the meeting, and who from their side is joining? I won't guess.",
    workMinutes: 6,
  },
  {
    suggestion: 'Harborline Freight. 45-minute QBR. Their COO, Priya Shah, is joining.',
    reply:
      'Harborline Freight is a fictional account in this replay. Last quarter they had two late sailings out of Savannah, and they asked for a recovery date.\n\nI can write the opener, the risks, or a follow-up. Name one.',
    workMinutes: 17,
  },
  {
    suggestion: 'What should I open with?',
    reply:
      'Three openers. Pick one, then ask for the next piece.\n\n1. The Savannah recovery date, then stop talking.\n2. Ask what would make Thursday a waste of Priya’s time.\n3. The renewal, only if you have already decided it is at risk.\n\nThere is no brief yet. Ask if you want one.',
    workMinutes: 11,
  },
  {
    suggestion: 'What are the risks if I lead with Savannah?',
    reply:
      'Two risks, and then I wait.\n\n• It sounds like an excuse if the date moves again.\n• Priya may turn the meeting to the renewal before you finish.\n\nThe follow-up stays unwritten until you ask for it.',
    workMinutes: 13,
  },
  {
    suggestion: 'Draft a follow-up I can send after.',
    reply:
      'Subject: Thursday — Savannah recovery date\n\nPriya — thank you for the time. We will send the Savannah recovery date by Friday noon.\n\nI did not check the calendar. Ask if you want that, a question list, or a one-page brief.',
    workMinutes: 18,
  },
  {
    suggestion: 'What else should I know before Thursday?',
    reply:
      'Still waiting on you. I can do one more piece if you name it: a question list, a one-page brief, or a calendar check. I will not start any of them on my own.',
    workMinutes: 7,
  },
]

export function chatAttentionMinutes(prompts: number): number {
  return prompts * CHAT_TURN_MINUTES
}

export function chatWorkMinutes(repliesLanded: number): number {
  return CHAT_TURNS.slice(0, Math.max(0, repliesLanded)).reduce((sum, turn) => sum + turn.workMinutes, 0)
}

export function replyForTurn(index: number): { text: string; workMinutes: number; inScript: boolean } {
  const turn = CHAT_TURNS[index]
  if (!turn) {
    return {
      text: 'This chat script is finished. Reset to play it again. A live chat box would still be waiting on your next prompt, and it would still not start the next piece alone.',
      workMinutes: 0,
      inScript: false,
    }
  }
  return { text: turn.reply, workMinutes: turn.workMinutes, inScript: true }
}

export type DecisionId = 'lead' | 'renewal' | 'hold'

export type Decision = {
  id: DecisionId
  choice: Choice
  note: string
}

export type Block =
  | { type: 'p'; text: string }
  | { type: 'ul'; items: string[] }

export type Artifact = {
  id: string
  kicker: string
  title: string
  blocks: Block[]
  workMinutes: number
}

export type WorkStep = {
  type: 'work'
  id: 'brief' | 'questions' | 'risks' | 'followup' | 'watch'
  label: string
  status: string
  delayMs: number
  workMinutes: number
}

export type JudgmentStep = {
  type: 'judgment'
  id: DecisionId
  label: string
  ask: string
  why: string
  changeSeed: string
}

export type DeskStep = WorkStep | JudgmentStep

export const DESK_STEPS: readonly DeskStep[] = [
  {
    type: 'work',
    id: 'brief',
    label: 'Brief',
    status: 'Reading the account and the last QBR',
    delayMs: 2800,
    workMinutes: 48,
  },
  {
    type: 'work',
    id: 'questions',
    label: 'Questions',
    status: 'Writing the questions you would otherwise have to prompt for',
    delayMs: 2400,
    workMinutes: 30,
  },
  {
    type: 'judgment',
    id: 'lead',
    label: 'Lead',
    ask: 'Lead with the late Savannah sailings?',
    why: 'The brief assumes Priya wants the recovery date first. That is a judgment call. The desk will not guess it for you.',
    changeSeed: 'Lead with the renewal, and keep Savannah as a backup.',
  },
  {
    type: 'work',
    id: 'risks',
    label: 'Risks',
    status: 'Drafting the risks for the room',
    delayMs: 2400,
    workMinutes: 42,
  },
  {
    type: 'judgment',
    id: 'renewal',
    label: 'Renewal',
    ask: 'Mark the renewal as at risk?',
    why: 'How hard to push is yours. Approve marks it at risk. Reject leaves it as a watch item.',
    changeSeed: 'Mention the renewal only if Priya raises it.',
  },
  {
    type: 'work',
    id: 'followup',
    label: 'Follow-up',
    status: 'Drafting the follow-up from the calls you already made',
    delayMs: 2200,
    workMinutes: 36,
  },
  {
    type: 'judgment',
    id: 'hold',
    label: 'Hold',
    ask: 'Queue this follow-up for after the meeting?',
    why: 'Approve queues it for you. Reject holds the draft on the desk. Nothing is sent either way.',
    changeSeed: 'Subject: Thursday — next step only',
  },
  {
    type: 'work',
    id: 'watch',
    label: 'Watch',
    status: 'Holding the outcome. Checking that Thursday is still Thursday.',
    delayMs: 1800,
    workMinutes: 24,
  },
]

export function deskWorkMinutes(): number {
  return DESK_STEPS.reduce((sum, step) => sum + (step.type === 'work' ? step.workMinutes : 0), 0)
}

export function deskAttentionMinutes(handedOff: boolean, decisions: readonly Decision[]): number {
  if (!handedOff) return 0
  return HANDOFF_MINUTES + decisions.reduce((sum, decision) => sum + JUDGMENT_MINUTES[decision.choice], 0)
}

export function choiceLabel(choice: Choice): string {
  if (choice === 'approve') return 'Approved'
  if (choice === 'reject') return 'Rejected'
  return 'Changed'
}

function decisionFor(decisions: readonly Decision[], id: DecisionId): Decision | undefined {
  return decisions.find((decision) => decision.id === id)
}

function blockText(blocks: Block[]): string {
  return blocks
    .map((block) => (block.type === 'p' ? block.text : block.items.join('\n')))
    .join('\n')
}

export function artifactText(artifact: Artifact): string {
  return blockText(artifact.blocks)
}

export function artifactFor(id: WorkStep['id'], outcome: string, decisions: readonly Decision[]): Artifact {
  const quoted = outcome.trim() || PREFILLED_OUTCOME
  if (id === 'brief') {
    return {
      id,
      kicker: 'Brief',
      title: 'Thursday · Harborline Freight',
      workMinutes: 48,
      blocks: [
        { type: 'p', text: `Outcome you handed off: “${quoted}”` },
        {
          type: 'p',
          text: 'Harborline Freight is fictional. Thursday is a 45-minute QBR. Priya Shah, COO, is on the invite. Last quarter: two late sailings out of Savannah. They asked for a recovery date, not a roadmap.',
        },
        {
          type: 'p',
          text: 'Open with the recovery date. Hold the feature list until they ask for it.',
        },
      ],
    }
  }
  if (id === 'questions') {
    return {
      id,
      kicker: 'Questions',
      title: 'Ask Priya these, in this order',
      workMinutes: 30,
      blocks: [
        {
          type: 'ul',
          items: [
            'When does Savannah need to be back on the published window?',
            'Are you in the room to decide, or to be briefed?',
            'What would make Thursday a waste of your time?',
          ],
        },
      ],
    }
  }
  if (id === 'risks') return risksArtifact(decisions)
  if (id === 'followup') return followupArtifact(decisions)
  return watchArtifact(decisions)
}

function risksArtifact(decisions: readonly Decision[]): Artifact {
  const lead = decisionFor(decisions, 'lead')
  let intro = 'You approved the Savannah lead. These are the ways that opening can go wrong.'
  let items = [
    'It sounds like an excuse if the recovery date moves again.',
    'Priya may turn the hour to the renewal before you finish the lane.',
    'A feature update, if you reach for one, will read as a dodge.',
  ]
  if (lead?.choice === 'reject') {
    intro = 'You rejected the Savannah lead. The room may still bring the late sailings up before you do.'
    items = [
      'Walking in without a recovery date leaves Priya to set the agenda.',
      'If she opens with Savannah, you will be answering rather than framing.',
      'A feature update will not substitute for the date she already asked for.',
    ]
  } else if (lead?.choice === 'change') {
    intro = `You changed the lead. The desk is using your line: “${lead.note}”`
    items = [
      'A rewritten opening still needs a date behind it, or it is only a tone change.',
      'Priya may ask about Savannah anyway. Have the date ready even if you do not lead with it.',
      'A feature update still reads as a dodge if the date is missing.',
    ]
  }
  return {
    id: 'risks',
    kicker: 'Risks',
    title: 'What can go wrong in the room',
    workMinutes: 42,
    blocks: [
      { type: 'p', text: intro },
      { type: 'ul', items },
    ],
  }
}

function followupArtifact(decisions: readonly Decision[]): Artifact {
  const lead = decisionFor(decisions, 'lead')
  const renewal = decisionFor(decisions, 'renewal')
  let subject = 'Thursday — Savannah recovery date'
  let body =
    'Priya — thank you for the time on Thursday. We will send the Savannah recovery date by Friday noon.'
  if (lead?.choice === 'reject') {
    subject = 'Thursday — your agenda'
    body =
      'Priya — thank you for the time. We left the Savannah dates for you to raise, and we will follow the agenda you set.'
  } else if (lead?.choice === 'change') {
    subject = 'Thursday — the opening you set'
    body = `Priya — thank you for the time. We will follow the opening we agreed: “${lead.note}”`
  }
  let renewalLine = 'The renewal stays off the page until you decide how hard to push.'
  if (renewal?.choice === 'approve') {
    renewalLine =
      'We are treating the renewal as at risk and will come back with a save plan, not a feature list.'
  } else if (renewal?.choice === 'reject') {
    renewalLine = 'The renewal stays a watch item. We will not lead with it.'
  } else if (renewal?.choice === 'change') {
    renewalLine = `On the renewal, we will follow your line: “${renewal.note}”`
  }
  return {
    id: 'followup',
    kicker: 'Follow-up',
    title: subject,
    workMinutes: 36,
    blocks: [
      { type: 'p', text: body },
      { type: 'p', text: renewalLine },
      { type: 'p', text: 'Scripted draft. Nothing is sent from this page.' },
    ],
  }
}

function watchArtifact(decisions: readonly Decision[]): Artifact {
  const hold = decisionFor(decisions, 'hold')
  let line = 'The follow-up is queued for you after the meeting. Nothing was sent.'
  if (hold?.choice === 'reject') {
    line = 'The follow-up is held on the desk. Nothing was sent.'
  } else if (hold?.choice === 'change') {
    line = `The follow-up keeps the subject you wrote: “${hold.note}” Nothing was sent.`
  }
  return {
    id: 'watch',
    kicker: 'Watch',
    title: 'Still on the outcome',
    workMinutes: 24,
    blocks: [
      {
        type: 'p',
        text: `${line} The calendar in this replay still reads Thursday 2:00–2:45. The desk will not open a new workstream until you hand it a new outcome.`,
      },
    ],
  }
}

export type StreamItem =
  | { kind: 'artifact'; artifact: Artifact }
  | { kind: 'decision'; ask: string; decision: Decision }

/** Steps strictly before stepIndex are already on the desk. */
export function deskStream(stepIndex: number, outcome: string, decisions: readonly Decision[]): StreamItem[] {
  const items: StreamItem[] = []
  let judgment = 0
  const end = Math.min(stepIndex, DESK_STEPS.length)
  for (let i = 0; i < end; i++) {
    const step = DESK_STEPS[i]
    if (step.type === 'work') {
      items.push({ kind: 'artifact', artifact: artifactFor(step.id, outcome, decisions) })
    } else {
      const decision = decisions[judgment]
      judgment += 1
      if (decision) items.push({ kind: 'decision', ask: step.ask, decision })
    }
  }
  return items
}

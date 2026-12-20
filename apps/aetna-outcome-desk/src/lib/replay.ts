/** Illustrative script for the Aetna outcome-desk replay. Not a measurement of a model. */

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

export const PREFILLED_OUTCOME =
  'Turn the Aetna Health clinical-study approval request into a solution proposal I can take to review.'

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
    suggestion: 'Restate the problem from the Aetna Health session.',
    reply:
      'From the session.\n\nAetna Health, New York. The goal is a solution for this Automat-it customer: automate clinical study approvals.\n\nRead the study documents. Confirm every city and state has approved. Send tailored verification emails to approvers. Profile and recruit more than 100 in-network doctors to take part and validate the study.\n\nEach manual step today takes 2 to 5 hours at $500 an hour. Governance and clinical study delays are holding up funding for new projects.\n\nThe sponsor who agreed is the Chief Marketing MD. Office hours pushed back that clinical operations or medical affairs usually own this, not marketing. A real person on their side will work with Automat-it. The session did not record that person’s name.\n\nThe session stopped at the status-quo question: who does the work today, the cost per unit, and studies per year.\n\nThe flow stays unwritten until you ask.',
    workMinutes: 12,
  },
  {
    suggestion: 'Sketch the approval flow.',
    reply:
      'Example data. This order is a sketch for the review. The session named the activities and did not set this sequence.\n\n1. Read the study documents.\n2. Confirm every city and state has approved.\n3. Draft a tailored verification email for each approver. A person sends it.\n4. Profile and recruit more than 100 in-network doctors.\n\nNo city count and no timeline. The risks stay unwritten until you ask.',
    workMinutes: 14,
  },
  {
    suggestion: 'List the risks and the open questions.',
    reply:
      'From the session:\n\n• The Chief Marketing MD agreed to sponsor this. Office hours pushed back that clinical operations or medical affairs usually own it.\n• A counterpart on their side was agreed. The name was not recorded.\n• Who does the work today, the cost per unit, and studies per year are still open. The only cost figure is 2 to 5 hours at $500 an hour.\n\nExample data: treating a verification email as sent before a person checks the city and state result.\n\nThe outline stays unwritten until you ask.',
    workMinutes: 10,
  },
  {
    suggestion: 'Draft the proposal outline for review.',
    reply:
      'Headings for an internal review. Example data where the line says so. The owner and the first slice stay open, because this chat does not decide them.\n\n1. Situation. Aetna Health, New York. From the session.\n2. What was asked. Documents, city and state checks, verification emails, more than 100 doctors. From the session.\n3. Cost of a manual step. 2 to 5 hours at $500 an hour. No year total. From the session.\n4. Example flow. The sketch you already asked for.\n5. First slice. Blank until you decide it.\n6. Owner. Blank until you decide it.\n7. Open. Who does the work today, cost per unit, studies per year.\n\nThis is an outline, not the review packet. Another prompt will not assemble it.',
    workMinutes: 12,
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
      text: 'This chat script is finished. Reset to play it again. Another prompt still waits, and it still will not assemble the proposal.',
      workMinutes: 0,
      inScript: false,
    }
  }
  return { text: turn.reply, workMinutes: turn.workMinutes, inScript: true }
}

export type DecisionId = 'owner' | 'slice' | 'review'

export type Decision = {
  id: DecisionId
  choice: Choice
  note: string
}

export type Badge = 'session' | 'example' | 'mixed'

export type Block =
  | { type: 'p'; text: string }
  | { type: 'ul'; items: string[] }
  | { type: 'ol'; items: string[] }

export type Artifact = {
  id: string
  badge: Badge
  kicker: string
  title: string
  blocks: Block[]
  workMinutes: number
}

export function badgeLabel(badge: Badge): string {
  if (badge === 'session') return 'From the session'
  if (badge === 'example') return 'Example data'
  return 'Session and example data'
}

export type WorkStep = {
  type: 'work'
  id: 'problem' | 'flow' | 'risks' | 'outline' | 'packet'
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
    id: 'problem',
    label: 'Problem',
    status: 'Restating the problem from the session',
    delayMs: 2800,
    workMinutes: 48,
  },
  {
    type: 'work',
    id: 'flow',
    label: 'Flow',
    status: 'Sketching an example approval flow',
    delayMs: 4500,
    workMinutes: 30,
  },
  {
    type: 'judgment',
    id: 'owner',
    label: 'Owner',
    ask: 'Name the Chief Marketing MD as the workflow owner?',
    why: 'The sponsor who agreed is the Chief Marketing MD. Office hours pushed back that clinical operations or medical affairs usually own this, not marketing. That call is yours.',
    changeSeed: 'Sponsor is the Chief Marketing MD. Ask clinical operations or medical affairs to own the workflow.',
  },
  {
    type: 'work',
    id: 'risks',
    label: 'Risks',
    status: 'Writing the risks and the open questions',
    delayMs: 2600,
    workMinutes: 42,
  },
  {
    type: 'judgment',
    id: 'slice',
    label: 'Slice',
    ask: 'Make the first slice the approval check plus the verification email?',
    why: 'The request also includes profiling and recruiting more than 100 in-network doctors. How narrow the first slice is an architecture choice, so it is example data. That call is yours.',
    changeSeed: 'First slice is the city and state check only. Hold the emails and the doctor recruiting.',
  },
  {
    type: 'work',
    id: 'outline',
    label: 'Outline',
    status: 'Drafting the proposal outline',
    delayMs: 2400,
    workMinutes: 36,
  },
  {
    type: 'judgment',
    id: 'review',
    label: 'Review',
    ask: 'Take this to review with the status-quo questions still open?',
    why: 'The live session stopped before who does the work today, cost per unit, and studies per year. Approve marks the packet review-ready and leaves those blank. Reject holds the draft. The blanks stay blank either way.',
    changeSeed: 'Ready for an internal review, and not for the customer. Leave studies per year blank.',
  },
  {
    type: 'work',
    id: 'packet',
    label: 'Packet',
    status: 'Assembling the review packet',
    delayMs: 2000,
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

export function ownerLine(decisions: readonly Decision[]): string {
  const owner = decisionFor(decisions, 'owner')
  if (owner?.choice === 'reject') {
    return 'Owner for this proposal: clinical operations or medical affairs. The Chief Marketing MD remains the sponsor who agreed.'
  }
  if (owner?.choice === 'change') {
    return `Owner, in your words: "${owner.note}"`
  }
  return 'Owner for this proposal: the Chief Marketing MD. Office hours pushed back that clinical operations or medical affairs usually own this work.'
}

export function sliceLine(decisions: readonly Decision[]): string {
  const slice = decisionFor(decisions, 'slice')
  if (slice?.choice === 'reject') {
    return 'First slice, example data: keep doctor recruiting in the first slice beside the approval check and the verification email.'
  }
  if (slice?.choice === 'change') {
    return `First slice, example data, in your words: "${slice.note}"`
  }
  return 'First slice, example data: read the study documents, confirm every city and state has approved, and draft the tailored verification email. Doctor recruiting waits for a later slice.'
}

export function reviewLine(decisions: readonly Decision[]): string {
  const review = decisionFor(decisions, 'review')
  if (review?.choice === 'reject') {
    return 'Review status: held. The status-quo questions are still open, so this draft is not marked review-ready.'
  }
  if (review?.choice === 'change') {
    return `Review status, in your words: "${review.note}" The status-quo questions stay blank.`
  }
  return 'Review status: ready for an internal review. The status-quo questions stay blank.'
}

export function closingLine(decisions: readonly Decision[]): string {
  const review = decisionFor(decisions, 'review')
  if (review?.choice === 'reject') {
    return 'Held. The draft stays on the desk and is not marked review-ready. The status-quo numbers stay blank.'
  }
  if (review?.choice === 'change') {
    return 'The packet is on the desk with your review line. Example sections are labeled. The status-quo numbers stay blank.'
  }
  return 'The review packet is on the desk. Example sections are labeled. The status-quo numbers stay blank.'
}

const OPEN_STATUS_QUO = 'who does the work today, the cost per unit, and studies per year'

export function artifactFor(id: WorkStep['id'], outcome: string, decisions: readonly Decision[]): Artifact {
  const quoted = outcome.trim() || PREFILLED_OUTCOME
  if (id === 'problem') return problemArtifact(quoted)
  if (id === 'flow') return flowArtifact()
  if (id === 'risks') return risksArtifact(decisions)
  if (id === 'outline') return outlineArtifact(decisions)
  return packetArtifact(quoted, decisions)
}

function problemArtifact(quoted: string): Artifact {
  return {
    id: 'problem',
    badge: 'session',
    kicker: 'Problem',
    title: 'Aetna Health, New York',
    workMinutes: 48,
    blocks: [
      { type: 'p', text: `Outcome handed off: "${quoted}"` },
      {
        type: 'p',
        text: 'From the session. The goal is a solution for this Automat-it customer: automate clinical study approvals.',
      },
      {
        type: 'p',
        text: 'Read the study documents. Confirm that every city and state has approved. Send tailored verification emails to approvers. Profile and recruit more than 100 in-network doctors to take part and validate the study.',
      },
      {
        type: 'p',
        text: 'Today each manual step takes 2 to 5 hours at $500 an hour. That rate is from the session.',
      },
      {
        type: 'p',
        text: 'Why now: governance and clinical study delays are holding up funding for new projects.',
      },
      {
        type: 'p',
        text: 'The sponsor who agreed is the Chief Marketing MD. Office hours pushed back that clinical operations or medical affairs usually own this, not marketing. They agreed a real person from their side will work with Automat-it. The session did not record that person’s name.',
      },
      {
        type: 'p',
        text: `The live session stopped at the status-quo question: ${OPEN_STATUS_QUO}. Those answers are blank in this replay.`,
      },
    ],
  }
}

function flowArtifact(): Artifact {
  return {
    id: 'flow',
    badge: 'example',
    kicker: 'Flow',
    title: 'Example approval flow',
    workMinutes: 30,
    blocks: [
      {
        type: 'p',
        text: 'Example data. This sequence is a sketch for the internal review. The session named the activities. It did not set this order, a city count, or a timeline.',
      },
      {
        type: 'ol',
        items: [
          'Read the study documents the request named.',
          'Confirm every city and state in those documents has approved.',
          'Draft a tailored verification email to each approver. A person sends it. This page sends nothing.',
          'Profile in-network doctors and recruit more than 100 to take part and validate the study. The next judgment decides whether this sits in the first slice.',
        ],
      },
    ],
  }
}

function risksArtifact(decisions: readonly Decision[]): Artifact {
  const owner = decisionFor(decisions, 'owner')
  let intro =
    'You named the Chief Marketing MD as the workflow owner for this proposal. The office-hours pushback stays beside that call.'
  if (owner?.choice === 'reject') {
    intro =
      'You left the workflow with clinical operations or medical affairs. The Chief Marketing MD stays the sponsor who agreed.'
  } else if (owner?.choice === 'change') {
    intro = `You rewrote the owner line. The desk is using your words: "${owner.note}"`
  }
  return {
    id: 'risks',
    badge: 'mixed',
    kicker: 'Risks',
    title: 'Risks and open questions',
    workMinutes: 42,
    blocks: [
      { type: 'p', text: intro },
      {
        type: 'ul',
        items: [
          'From the session: a counterpart on Aetna’s side will work with Automat-it. The session did not record their name.',
          `From the session: still open, because the live session stopped here. ${OPEN_STATUS_QUO}.`,
          'From the session: the only cost figure on record is 2 to 5 hours at $500 an hour for each manual step.',
          'Example data: a verification email treated as sent before a person has checked the city and state result.',
          'Example data: putting doctor recruiting in the same first release as the approval check.',
        ],
      },
    ],
  }
}

function outlineArtifact(decisions: readonly Decision[]): Artifact {
  return {
    id: 'outline',
    badge: 'mixed',
    kicker: 'Outline',
    title: 'Proposal outline for review',
    workMinutes: 36,
    blocks: [
      {
        type: 'p',
        text: 'Example data in the wording of this outline. Session lines are marked. The status-quo blanks stay blank.',
      },
      {
        type: 'ol',
        items: [
          'Situation, from the session: Aetna Health, New York. Governance and clinical study delays are holding up funding for new projects.',
          'What was asked, from the session: read the study documents, confirm every city and state has approved, send tailored verification emails, and profile and recruit more than 100 in-network doctors.',
          'Cost of a manual step, from the session: 2 to 5 hours at $500 an hour. Studies per year was not answered, so this outline has no year total.',
          'Example flow: the four-step sketch already on the desk.',
          sliceLine(decisions),
          ownerLine(decisions),
          'Counterpart, from the session: a real person on Aetna’s side will work with Automat-it. The name was not recorded.',
          `Open, from the session: ${OPEN_STATUS_QUO}.`,
          'Ask of the review, example data: read the slice and the owner call. This outline is for an internal review.',
        ],
      },
    ],
  }
}

function packetArtifact(quoted: string, decisions: readonly Decision[]): Artifact {
  return {
    id: 'packet',
    badge: 'mixed',
    kicker: 'Packet',
    title: 'Review packet · Aetna Health',
    workMinutes: 24,
    blocks: [
      { type: 'p', text: reviewLine(decisions) },
      { type: 'p', text: `Outcome handed off: "${quoted}"` },
      {
        type: 'p',
        text: 'From the session: Aetna Health, New York. Why now: governance and clinical study delays are holding up funding for new projects.',
      },
      { type: 'p', text: 'From the session: each manual step takes 2 to 5 hours at $500 an hour.' },
      { type: 'p', text: ownerLine(decisions) },
      { type: 'p', text: sliceLine(decisions) },
      {
        type: 'p',
        text: `From the session, still blank: ${OPEN_STATUS_QUO}.`,
      },
      {
        type: 'p',
        text: 'Example data on this packet: the flow sequence, the first-slice wording, and the outline. Those lines are a sketch for the review.',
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

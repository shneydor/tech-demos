import { scoreTask } from './rubric'
import type { Frequency, Pattern, Quadrant, Task } from './types'

type PatternSpec = {
  label: string
  /** Matched against the task name, in PATTERN_ORDER. */
  match: RegExp
  output: string
  /** Replaces the schedule when the work follows an event. */
  event?: string
  steps: string[]
  notAllowed: string[]
  /** What the human approves when the agent only drafts. */
  approve: string
}

export const PATTERN_SPECS: Record<Pattern, PatternSpec> = {
  live: {
    label: 'Live conversation',
    match: /\b(1:1s?|one-on-ones?|interviews?|(live|client|customer|discovery|sales) (discovery )?(calls?|meetings?)|negotiat\w*|coaching)\b/i,
    output: 'a one-page brief before, and a list of follow-ups after',
    event: 'The day before each conversation, and again right after it',
    steps: [
      'Collect what is already known about the person and the topic.',
      'Write a one-page brief: context, open questions, what I want out of it.',
      'Stay out of the conversation itself.',
      'Afterwards, turn my notes into a list of follow-ups with owners.',
    ],
    notAllowed: ['Joining or speaking for me', 'Making commitments on my behalf'],
    approve: 'The follow-up list',
  },
  notes: {
    label: 'Notes and summaries',
    match: /\b(notes|minutes|transcripts?|recaps?|summar\w+)\b/i,
    output: 'a short summary with decisions, owners and dates',
    event: 'When a call ends and its transcript is ready',
    steps: [
      'Read the whole transcript or raw notes.',
      'List decisions, action items, owners and dates.',
      'Write a summary of ten lines or fewer.',
      'Mark anything unclear as a question instead of guessing.',
    ],
    notAllowed: ['Inventing an owner or a date', 'Sharing notes outside the attendee list'],
    approve: 'The action items and owners',
  },
  questionnaire: {
    label: 'Questionnaire answers',
    match: /\b(rfps?|rfis?|questionnaires?|security reviews?)\b/i,
    output: 'a draft answer per question, each with its source',
    event: 'When a new questionnaire arrives',
    steps: [
      'Split the file into numbered questions.',
      'Find the closest approved answer for each one.',
      'Adapt it to the wording of the question and note the source.',
      'Leave questions with no approved source blank and flag them.',
      'Return the filled file plus a list of the flagged questions.',
    ],
    notAllowed: [
      'Claiming a feature, certification or date with no approved source',
      'Submitting the response',
    ],
    approve: 'Every flagged question, and the full response before it is submitted',
  },
  environment: {
    label: 'Environment upkeep',
    match: /\b(resets?|environments?|sandbox\w*|provision\w*|backups?|cleanup)\b/i,
    output: 'a ready environment and a short check log',
    steps: [
      'Check that nobody is using the environment.',
      'Run the runbook in order, one step at a time.',
      'Load the standard seed data.',
      'Run the smoke checks and record each result.',
      'If a check fails, stop and report the step and the error.',
    ],
    notAllowed: [
      'Touching any environment not named in the runbook',
      'Deleting data the runbook does not mention',
      'Changing access or billing settings',
    ],
    approve: 'The check log',
  },
  estimate: {
    label: 'Estimates and numbers',
    match: /\b(cost|costs|estimates?|pricing|quotes?|budgets?|forecasts?|pull\w* numbers)\b/i,
    output: 'a line-by-line sheet with every assumption listed',
    steps: [
      'Read the sizing inputs and list any that are missing.',
      'Look up each unit price and note where and when it was read.',
      'Calculate low, expected and high cases.',
      'List every assumption beside the total.',
      'Recalculate once from scratch and compare the totals.',
    ],
    notAllowed: ['Guessing a missing price', 'Offering a discount', 'Sending the number to anyone'],
    approve: 'The assumptions and the final number',
  },
  diagram: {
    label: 'Diagrams and designs',
    match: /\b(diagrams?|architectures?|designs?|wireframes?)\b/i,
    output: 'an editable diagram draft and a list of open questions',
    event: 'When requirements are added or changed',
    steps: [
      'List the systems, users and data flows in the requirements.',
      'Pick the closest reference design and say why.',
      'Draft the diagram in an editable text format.',
      'Label every connection with what moves across it.',
      'List the assumptions and the choices I still need to make.',
    ],
    notAllowed: ['Choosing between options with real trade-offs', 'Adding a component the requirements do not support'],
    approve: 'The design choices, before anyone else sees the diagram',
  },
  code: {
    label: 'Code scaffolding',
    match: /\b(pocs?|scaffold\w*|prototypes?|code|coding|boilerplate|scripts?)\b/i,
    output: 'a branch that runs, with a README and a list of what is stubbed',
    event: 'When a new brief is approved',
    steps: [
      'Restate the brief as a list of checks the result must pass.',
      'Start from the starter repo on a new branch.',
      'Build the thinnest version that runs end to end.',
      'Run it, run the tests, and fix what fails.',
      'Write a README that says what is real and what is stubbed.',
    ],
    notAllowed: ['Using real customer data', 'Committing secrets', 'Merging or deploying'],
    approve: 'The scope at the start, and the branch before it is shared',
  },
  slides: {
    label: 'Slides',
    match: /\b(slides?|decks?|presentations?)\b/i,
    output: 'a draft deck in the usual template',
    event: 'Two days before each presentation',
    steps: [
      'Write the one point the audience should leave with.',
      'Outline the deck as one headline per slide.',
      'Fill the template with the outline and the data.',
      'Give the source of every number in the speaker notes.',
    ],
    notAllowed: ['Using a number with no source', 'Sharing the deck'],
    approve: 'The outline first, then the finished deck',
  },
  chase: {
    label: 'Chasing updates',
    match: /\b(chas\w+|nudg\w+|remind\w*|follow(ing)? up with)\b/i,
    output: 'a polite nudge per late item and a list of what is still open',
    steps: [
      'List open items that are past due or have gone quiet.',
      'Check whether the answer is already posted somewhere.',
      'Write a short nudge that names the item and the date.',
      'Record replies and update the open list.',
      'Bring me anything that has been nudged twice.',
    ],
    notAllowed: ['Nudging the same person more than once a day', 'Escalating to a manager'],
    approve: 'Any message to someone outside the team',
  },
  report: {
    label: 'Recurring report',
    match: /\b(reports?|status|updates?|dashboards?|newsletters?)\b/i,
    output: 'a finished report in the usual format',
    steps: [
      'Pull the latest numbers and changes.',
      'Compare them with the last report.',
      'Lead with what changed, good or bad.',
      'Fill the usual format and give a source for each number.',
      'Flag anything missing or odd at the top.',
    ],
    notAllowed: ['Filling a gap with an estimate', 'Sending it to anyone'],
    approve: 'The final version',
  },
  message: {
    label: 'Messages and inbox',
    match: /\b(e-?mails?|inbox|repl(y|ies)|messages?|repeat questions|chat|tickets?)\b/i,
    output: 'sorted messages with a draft reply for each one that needs it',
    steps: [
      'Read each new message and the thread behind it.',
      'Sort it: needs a reply, needs me, or no action.',
      'Draft a reply using only facts from the listed sources.',
      'Put anything sensitive, angry or unclear in the "needs me" group.',
      'Leave me one list: drafts, open questions, and what was skipped.',
    ],
    notAllowed: ['Promising a date, price or feature', 'Deleting messages', 'Sending without my ok'],
    approve: 'Every message before it is sent',
  },
  research: {
    label: 'Research and prep',
    match: /\b(prep\w*|research\w*|briefs?|briefings?|competitive|discovery)\b/i,
    output: 'a one-page brief with sources',
    event: 'The day before each meeting on the calendar',
    steps: [
      'Read the listed sources and note what is new since last time.',
      'Write five facts that matter, each with its source.',
      'List what is still unknown.',
      'Suggest five questions to ask.',
      'Fit it on one page.',
    ],
    notAllowed: ['Stating a guess as a fact', 'Contacting anyone'],
    approve: 'The brief, before I rely on it',
  },
  generic: {
    label: 'General task',
    match: /(?!)/,
    output: 'a finished draft ready for review',
    steps: [
      'Read the inputs and list anything missing.',
      'Do the work one step at a time, following my rules.',
      'Compare the result with the examples in good.md.',
      'Flag anything unusual instead of guessing.',
    ],
    notAllowed: ['Sending, publishing or deleting anything', 'Guessing when an input is missing'],
    approve: 'The final result',
  },
}

/** Most specific first. Live conversation and research are fallbacks, checked after these. */
const PATTERN_ORDER: Pattern[] = [
  'notes',
  'questionnaire',
  'environment',
  'code',
  'diagram',
  'slides',
  'chase',
  'estimate',
  'message',
  'report',
]

export function detectPattern(name: string): Pattern {
  if (/\bprep\w*\b/i.test(name)) return 'research'
  for (const pattern of PATTERN_ORDER) {
    if (PATTERN_SPECS[pattern].match.test(name)) return pattern
  }
  if (PATTERN_SPECS.live.match.test(name)) return 'live'
  if (PATTERN_SPECS.research.match.test(name)) return 'research'
  return 'generic'
}

const SCHEDULE: Record<Frequency, string> = {
  daily: 'Every workday morning',
  several: 'On a set schedule, a few times a week',
  weekly: 'Once a week, on a fixed day',
  biweekly: 'Every second week, on a fixed day',
  monthly: 'Once a month, on a fixed date',
  ondemand: 'When I ask for it',
}

export type Blueprint = {
  pattern: Pattern
  patternLabel: string
  quadrant: Quadrant
  mission: string
  trigger: string
  inputs: string[]
  steps: string[]
  tools: string[]
  notAllowed: string[]
  checkpoint: string
  prompt: string
  judge: string
  good: string
  lessons: string
}

const splitList = (text: string) =>
  text
    .split(/[,;\n]/)
    .map((item) => item.trim())
    .filter(Boolean)

const bullets = (items: string[]) => items.map((item) => `- ${item}`).join('\n')
const numbered = (items: string[]) =>
  items.map((item, index) => `${index + 1}. ${item}`).join('\n')

function checkpointFor(quadrant: Quadrant, spec: PatternSpec): string {
  switch (quadrant) {
    case 'automate':
      return `${spec.approve}, for every run in week one. After that, exceptions plus one spot check a week.`
    case 'assist':
      return `${spec.approve}. Every run, with no exceptions.`
    case 'human':
      return 'You do the work and make the call. The agent only prepares and tidies up.'
    case 'ignore':
      return `${spec.approve}. Only set this up if the task starts taking more time.`
  }
}

export function buildBlueprint(task: Task): Blueprint {
  const pattern = task.pattern ?? detectPattern(task.name)
  const spec = PATTERN_SPECS[pattern]
  const { quadrant } = scoreTask(task)
  const name = task.name.trim()
  const trigger = spec.event ?? SCHEDULE[task.frequency]
  const inputs = splitList(task.inputs)
  const tools = splitList(task.tools)
  const mission =
    quadrant === 'human'
      ? `Support me on "${name}" by producing ${spec.output}. The work itself stays with me.`
      : `Handle "${name}" and produce ${spec.output}.`
  const checkpoint = checkpointFor(quadrant, spec)

  const prompt = `I want to hand off part of my job: ${name}.

Interview me first. Ask one question at a time, 10 at most. Then update this job.md with my answers and show it to me before you start.

# job.md

## Mission
${mission}

## Trigger
${trigger}.

## What you read
${inputs.length ? bullets(inputs) : '- Not listed yet. Ask me in the interview.'}

## Tools
${tools.length ? bullets(tools) : '- Not listed yet. Ask me in the interview.'}

## Steps
${numbered(spec.steps)}

## Not allowed
${bullets(spec.notAllowed)}

## Needs my ok
- ${checkpoint}

## Before you finish
- Compare your work with good.md.
- Follow every rule in lessons.md.
- If something is missing or unclear, stop and ask. Do not guess.`

  const judge = `You are the judge for: ${name}.

Score each result from 1 to 5 against good.md. A 5 means I would use it as is.

- 3 or less: send it back and say exactly what to fix.
- 4 or 5: show it to me with the score and one line on why.

Always score 1 if it does any of these:
${bullets(spec.notAllowed)}`

  const good = `# good.md: ${name}

## My best one
[Paste the best result you ever produced for this task.]

## Another good one
[Paste a second one that is good in a different way.]

## A bad one
[Paste one you would never use.]
Why it is bad: [Say why.]`

  const lessons = `# lessons.md: ${name}

Run the agent beside your real work for a week. Add an entry for each mistake.

wrong: [What it got wrong.]
why: [Why that matters.]
rule: [The rule to follow next time.]`

  return {
    pattern,
    patternLabel: spec.label,
    quadrant,
    mission,
    trigger,
    inputs,
    steps: spec.steps,
    tools,
    notAllowed: spec.notAllowed,
    checkpoint,
    prompt,
    judge,
    good,
    lessons,
  }
}

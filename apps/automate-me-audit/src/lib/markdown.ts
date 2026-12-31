import { buildBlueprint } from './blueprint'
import { SOURCE_URL } from './data'
import { buildRoadmap, sumHours, type PlanItem } from './roadmap'
import {
  FREQUENCY,
  QUADRANT_INFO,
  READINESS_FLOOR,
  READINESS_LINE,
  round1,
  scoreTask,
  VALUE_LINE,
} from './rubric'
import type { Source, Task } from './types'

const oneLine = (text: string) => text.replace(/\s+/g, ' ').trim()
const cell = (text: string) =>
  oneLine(text).replace(/\\/g, '\\\\').replace(/\|/g, '\\|') || '-'

const row = (cells: (string | number)[]) =>
  `| ${cells.map((value) => cell(String(value))).join(' | ')} |`

const SOURCE_LABEL: Record<Source, string> = {
  user: 'yours',
  template: 'template values',
  example: 'example data',
}

/** Longer than any backtick run inside, so pasted text can't close the block. */
function fence(text: string): string {
  const longest = Math.max(2, ...(text.match(/`+/g) ?? []).map((run) => run.length))
  const ticks = '`'.repeat(longest + 1)
  return `${ticks}text\n${text}\n${ticks}`
}

function planLines(items: PlanItem[]): string {
  if (!items.length) return '_Nothing here yet._'
  return items
    .map(
      ({ task, quadrant, hours, value }, index) =>
        `${index + 1}. **${oneLine(task.name)}** (${QUADRANT_INFO[quadrant].label}): about ${round1(hours)} h/week back, value ${value}`,
    )
    .join('\n')
}

export function toMarkdown(tasks: Task[], date: string): string {
  const plan = buildRoadmap(tasks)
  const hasExamples = tasks.some((task) => task.source === 'example')
  const hasTemplates = tasks.some((task) => task.source === 'template')
  const out: string[] = ['# Automate-Me Audit', '', `Exported ${date}.`, '']

  if (hasExamples) {
    out.push('> Contains example data. Rows marked "example data" were invented for the demo.', '')
  }
  if (hasTemplates) {
    out.push('> Rows marked "template values" use starting numbers nobody has edited.', '')
  }

  out.push(
    `**Estimated time back: about ${round1(plan.reclaimable)} of ${round1(plan.totalHours)} hours a week.** This is a rubric estimate, not a measurement.`,
    '',
    '## Roadmap',
    '',
    `### This week (about ${round1(sumHours(plan.week))} h/week)`,
    '',
    planLines(plan.week),
    '',
    `### This month (about ${round1(sumHours(plan.month))} h/week)`,
    '',
    planLines(plan.month),
    '',
    `### Later (about ${round1(sumHours(plan.later))} h/week)`,
    '',
    planLines(plan.later),
    '',
    '### Not on the plan',
    '',
    plan.offPlan.length
      ? plan.offPlan
          .map(({ task, quadrant }) => `- ${oneLine(task.name)} (${QUADRANT_INFO[quadrant].label})`)
          .join('\n')
      : '_Nothing here._',
    '',
    '## Tasks and scores',
    '',
    row(['Task', 'Hours/week', 'Frequency', 'Judgment', 'Rule-based', 'Readiness', 'Value', 'Result', 'Data']),
    '| --- | ---: | --- | ---: | ---: | ---: | ---: | --- | --- |',
  )
  for (const task of tasks) {
    const score = scoreTask(task)
    const moved = score.quadrant !== score.suggested
    out.push(
      row([
        task.name,
        task.hoursPerWeek,
        FREQUENCY[task.frequency].label,
        `${task.judgment}/5`,
        `${task.ruleBased}/5`,
        score.readiness,
        score.value,
        QUADRANT_INFO[score.quadrant].label +
          (moved ? ` (moved by you; rubric said ${QUADRANT_INFO[score.suggested].label})` : ''),
        SOURCE_LABEL[task.source],
      ]),
    )
  }

  out.push(
    '',
    `Readiness (0-100) = rules 45 + low judgment 35 + repetition 10 + inputs named 5 + tools named 5. Hours saved = hours/week x readiness %, or 0 below ${READINESS_FLOOR}. Value = hours saved x frequency weight. The lines are readiness ${READINESS_LINE} and value ${VALUE_LINE}.`,
    '',
    '## Agent blueprints',
    '',
  )
  for (const { task } of [...plan.week, ...plan.month, ...plan.later, ...plan.offPlan]) {
    const b = buildBlueprint(task)
    out.push(
      `### ${oneLine(task.name)}`,
      '',
      `- **Result:** ${QUADRANT_INFO[b.quadrant].label}`,
      `- **Trigger:** ${b.trigger}`,
      `- **Inputs:** ${b.inputs.join(', ') || 'not listed'}`,
      `- **Tools:** ${b.tools.join(', ') || 'not listed'}`,
      `- **Not allowed:** ${b.notAllowed.join('; ')}`,
      `- **Human checkpoint:** ${b.checkpoint}`,
      '',
      'Steps:',
      '',
      ...b.steps.map((step, index) => `${index + 1}. ${step}`),
      '',
      'Agent prompt:',
      '',
      fence(b.prompt),
      '',
    )
  }

  out.push(
    '---',
    '',
    `Method based on Greg Isenberg's carousel "how to automate your own job with ai agents before your company does": ${SOURCE_URL}`,
    '',
    'The rubric, thresholds and templates are this demo\'s own. Unofficial, not affiliated with Greg Isenberg.',
    '',
  )
  return out.join('\n')
}

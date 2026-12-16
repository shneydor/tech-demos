import type { Source } from '../data/workday.ts'

const LABEL: Record<Source, string> = {
  email: 'Email',
  slack: 'Slack',
  github: 'GitHub',
  linear: 'Linear',
  agent: 'Agent',
}

export function Badge({ source }: { source: Source }) {
  return <span className={`badge ${source}`}>{LABEL[source]}</span>
}

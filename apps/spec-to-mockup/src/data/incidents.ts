export type Severity = 'P1' | 'P2' | 'P3'

export type Incident = {
  id: string
  title: string
  site: string
  crew: string
  severity: Severity
  ageMin: number
  radio: 'up' | 'down'
  summary: string
}

export const EXAMPLE_LABEL = 'example data, not a live incident feed'

export const INCIDENTS: Incident[] = [
  {
    id: 'NL-441',
    title: 'Feeder trip, Dock 4',
    site: 'Harbor substation',
    crew: 'Crew B — Imani',
    severity: 'P1',
    ageMin: 6,
    radio: 'up',
    summary: 'Dock 4 lost feeder B. Crane crew is holding. On-call lead has not acknowledged.',
  },
  {
    id: 'NL-438',
    title: 'Gate reader offline',
    site: 'North yard gate',
    crew: 'Unassigned',
    severity: 'P2',
    ageMin: 22,
    radio: 'up',
    summary: 'Badge reader dropped. Night crew is using the paper log.',
  },
  {
    id: 'NL-429',
    title: 'Radio silence, Crew D',
    site: 'River span',
    crew: 'Crew D — Pavel',
    severity: 'P1',
    ageMin: 11,
    radio: 'down',
    summary: 'Last ping 11 minutes ago. Channel 3 is dead. Dispatch cannot raise the crew.',
  },
  {
    id: 'NL-417',
    title: 'Spare transformer warm',
    site: 'Yard stores',
    crew: 'Crew A — Noor',
    severity: 'P3',
    ageMin: 74,
    radio: 'up',
    summary: 'Temp 8° over baseline. Watching. Not blocking the shift.',
  },
]

export const EMPTY_COPY = 'No open incidents. Radio check at :00.'
export const RADIO_DOWN_COPY =
  'Channel 3 is down. Freeze new assignments. Use the paper fallback until the crew answers.'

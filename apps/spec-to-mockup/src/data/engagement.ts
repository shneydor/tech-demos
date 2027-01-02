export const EXAMPLE_LABEL = 'example data, fictional Tidewell Logistics engagement'

export const ENGAGEMENT = {
  customer: 'Tidewell Logistics',
  customerKind: 'Fictional software ISV',
  useCase: 'Support-triage agent for customer dispatch teams',
  sponsor: 'Mara Chen, CTO',
  execHours: 6,
  techHours: 16,
  productionIntent: '12-month production intent: yes',
  evalThreshold: 85,
}

export type Ticket = {
  id: string
  title: string
  account: string
  queue: string
  confidence: number
  ageMin: number
  summary: string
  tool: 'ok' | 'down'
}

export const TICKETS: Ticket[] = [
  {
    id: 'TW-204',
    title: 'Late pickup, Harbor DC',
    account: 'North Pier Foods',
    queue: 'Dispatch L1',
    confidence: 0.93,
    ageMin: 8,
    summary: 'Driver marked arrived. Dock says the trailer never checked in. Safe to propose a rebook.',
    tool: 'ok',
  },
  {
    id: 'TW-198',
    title: 'Missing POD, Route 12',
    account: 'Bluekiln Retail',
    queue: 'Dispatch L1',
    confidence: 0.88,
    ageMin: 21,
    summary: 'Proof of delivery photo is blank. Agent can ask the driver app once, then wait.',
    tool: 'ok',
  },
  {
    id: 'TW-191',
    title: 'Address mismatch on stop 4',
    account: 'Harbor Grain Co.',
    queue: 'Dispatch L2',
    confidence: 0.54,
    ageMin: 14,
    summary: 'Ship-to ZIP does not match the TMS stop. Confidence is below the handoff line.',
    tool: 'ok',
  },
  {
    id: 'TW-187',
    title: 'TMS lookup timeout',
    account: 'Redcedar Freight',
    queue: 'Dispatch L1',
    confidence: 0.0,
    ageMin: 5,
    summary: 'Order lookup failed. The agent cannot see the load. Tool/data unavailable.',
    tool: 'down',
  },
]

export const EMPTY_COPY = 'No open dispatch tickets. Next sweep in 10 minutes.'
export const HANDOFF_COPY =
  'Confidence 0.54 is below the charter line. Escalate to a human dispatcher. Do not auto-reply.'
export const TOOL_DOWN_COPY =
  'TMS lookup is unavailable. Hold the ticket. Do not invent a load status.'

export const ROI_EXAMPLE = {
  autonomousTasks: 380,
  unitCostUsd: 22,
  modelCostUsd: 510,
}

export const ROADMAP_OWNER = 'Mara Chen, CTO'

export const HANDOFF_PACK = [
  'Signed Agentic Charter v2',
  'Clickable mockup, Draft v2, four states',
  'Eval harness and last full-run score',
  'Production Roadmap with billing automation parked',
]

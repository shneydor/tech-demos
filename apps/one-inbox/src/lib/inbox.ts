import {
  THREADS,
  threadById,
  type Bucket,
  type Thread,
} from '../data/workday.ts'

export type { Bucket, Thread }
export { THREADS, threadById }

export type AgentIntent = 'merge' | 'hold' | 'unknown'

export type AgentRun = {
  instruction: string
  intent: AgentIntent
  shownSteps: number
  finished: boolean
  result: string | null
}

export type Runtime = {
  bucket: Bucket
  draft: string
  sentText: string | null
  handedTo: string | null
  agent: AgentRun | null
}

export type Learned = {
  kind: string
  kindLabel: string
  bucket: Bucket
  example: string
}

export type Receipt = {
  threadId: string
  keyLabel: string
  title: string
  text: string
}

export type Inbox = {
  byId: Record<string, Runtime>
  selectedId: string
  learned: Learned[]
  receipt: Receipt | null
}

export type Filter = 'open' | Bucket

export const BUCKET_LABEL: Record<Bucket, string> = {
  needs: 'Needs you',
  worth: 'Worth seeing',
  later: 'Sorted for later',
  hidden: 'Hidden',
  done: 'Done',
}

const OPEN_ORDER: Bucket[] = ['needs', 'worth', 'later', 'done']

export function initialInbox(): Inbox {
  const byId: Record<string, Runtime> = {}
  for (const thread of THREADS) {
    byId[thread.id] = {
      bucket: thread.bucket,
      draft: thread.draft,
      sentText: null,
      handedTo: null,
      agent: null,
    }
  }
  const first = THREADS.find((thread) => thread.bucket === 'needs') ?? THREADS[0]
  return {
    byId,
    selectedId: first.id,
    learned: [],
    receipt: null,
  }
}

export function counts(inbox: Inbox): Record<Bucket, number> {
  const tally: Record<Bucket, number> = {
    needs: 0,
    worth: 0,
    later: 0,
    hidden: 0,
    done: 0,
  }
  for (const thread of THREADS) tally[inbox.byId[thread.id].bucket] += 1
  return tally
}

export function idsIn(inbox: Inbox, filter: Filter): string[] {
  const buckets = filter === 'open' ? OPEN_ORDER : [filter]
  const ids: string[] = []
  for (const bucket of buckets) {
    for (const thread of THREADS) {
      if (inbox.byId[thread.id].bucket === bucket) ids.push(thread.id)
    }
  }
  return ids
}

export function select(inbox: Inbox, id: string): Inbox {
  if (!inbox.byId[id] || inbox.selectedId === id) return inbox
  return { ...inbox, selectedId: id }
}

export function moveSelection(inbox: Inbox, filter: Filter, dir: 1 | -1): Inbox {
  const ids = idsIn(inbox, filter)
  if (ids.length === 0) return inbox
  const index = ids.indexOf(inbox.selectedId)
  if (index === -1) return select(inbox, dir === 1 ? ids[0] : ids[ids.length - 1])
  const next = ids[index + dir]
  if (!next) return inbox
  return select(inbox, next)
}

export function intentFor(instruction: string): AgentIntent {
  const text = instruction.trim().toLowerCase()
  if (!text) return 'unknown'
  if (/\b(leave|hold|wait|review|not yet|don't|do not)\b/.test(text)) return 'hold'
  if (/\b(merge|ship|approve)\b/.test(text)) return 'merge'
  return 'unknown'
}

export function wasEdited(thread: Thread, run: Runtime): boolean {
  return run.draft !== thread.draft
}

export function primaryLabel(thread: Thread, run: Runtime): string | null {
  if (run.bucket === 'done' || run.handedTo) return null
  if (run.bucket === 'hidden') return 'Bring to Needs you'
  if (thread.agent) {
    if (run.agent && !run.agent.finished) return null
    if (run.agent?.finished && run.agent.intent !== 'unknown') return null
    return 'Merge'
  }
  if (!run.draft.trim()) return null
  if (thread.draftStyle === 'slide') return 'Looks good'
  if (thread.draftStyle === 'note') return 'Got it'
  return 'Send'
}

export function setDraft(inbox: Inbox, id: string, text: string): Inbox {
  const run = inbox.byId[id]
  if (!run || run.bucket === 'done') return inbox
  if (run.draft === text) return inbox
  return {
    ...inbox,
    byId: { ...inbox.byId, [id]: { ...run, draft: text } },
  }
}

export function moveTo(inbox: Inbox, id: string, bucket: Bucket): Inbox {
  const run = inbox.byId[id]
  const thread = threadById(id)
  if (!run || run.bucket === 'done' || run.bucket === bucket || bucket === 'done') return inbox
  const learned = inbox.learned.filter((rule) => rule.kind !== thread.kind)
  learned.push({
    kind: thread.kind,
    kindLabel: thread.kindLabel,
    bucket,
    example: thread.title,
  })
  return {
    ...inbox,
    byId: { ...inbox.byId, [id]: { ...run, bucket } },
    learned,
    receipt: {
      threadId: id,
      keyLabel: 'Move',
      title: 'Learned',
      text: `${thread.kindLabel} now goes to ${BUCKET_LABEL[bucket]}.`,
    },
  }
}

export function learnedWhy(inbox: Inbox, id: string): string | null {
  const thread = threadById(id)
  const rule = [...inbox.learned].reverse().find((item) => item.kind === thread.kind)
  if (!rule) return null
  return `${rule.kindLabel} now goes to ${BUCKET_LABEL[rule.bucket]}.`
}

function nextOpen(inbox: Inbox, exceptId: string): string {
  for (const bucket of ['needs', 'worth', 'later'] as const) {
    for (const thread of THREADS) {
      if (thread.id !== exceptId && inbox.byId[thread.id].bucket === bucket) return thread.id
    }
  }
  return exceptId
}

function approvalLine(thread: Thread): string {
  if (thread.draftStyle === 'slide') return 'Approved the slide with the 1 key'
  if (thread.draftStyle === 'note') return 'Noted with the 1 key'
  return `Sent ${thread.from}’s reply with the 1 key`
}

function markDone(inbox: Inbox, id: string, text: string): Inbox {
  const run = inbox.byId[id]
  const thread = threadById(id)
  const byId = {
    ...inbox.byId,
    [id]: { ...run, bucket: 'done' as const, sentText: text },
  }
  const next: Inbox = {
    ...inbox,
    byId,
    receipt: {
      threadId: id,
      keyLabel: '1',
      title: approvalLine(thread),
      text: 'Marked done. Nothing left this browser.',
    },
  }
  return { ...next, selectedId: nextOpen(next, id) }
}

export function startAgent(inbox: Inbox, id: string, instruction: string): Inbox {
  const thread = threadById(id)
  const run = inbox.byId[id]
  if (!thread.agent || !run || run.bucket === 'done') return inbox
  if (run.agent && !run.agent.finished) return inbox
  if (run.agent?.finished && run.agent.intent !== 'unknown') return inbox
  const trimmed = instruction.trim()
  const intent = intentFor(trimmed)
  if (intent === 'unknown') {
    return {
      ...inbox,
      byId: {
        ...inbox.byId,
        [id]: {
          ...run,
          agent: {
            instruction: trimmed || '…',
            intent,
            shownSteps: 0,
            finished: true,
            result: thread.agent.fallback,
          },
        },
      },
    }
  }
  return {
    ...inbox,
    byId: {
      ...inbox.byId,
      [id]: {
        ...run,
        agent: {
          instruction: trimmed,
          intent,
          shownSteps: 0,
          finished: false,
          result: null,
        },
      },
    },
  }
}

export function advanceAgent(inbox: Inbox, id: string): Inbox {
  const thread = threadById(id)
  const run = inbox.byId[id]
  const agent = run?.agent
  if (!thread.agent || !run || !agent || agent.finished || agent.intent === 'unknown') return inbox
  const script = agent.intent === 'merge' ? thread.agent.merge : thread.agent.hold
  const shown = agent.shownSteps + 1
  if (shown < script.steps.length) {
    return {
      ...inbox,
      byId: {
        ...inbox.byId,
        [id]: { ...run, agent: { ...agent, shownSteps: shown } },
      },
    }
  }
  return {
    ...inbox,
    byId: {
      ...inbox.byId,
      [id]: {
        ...run,
        bucket: 'done',
        sentText: script.result,
        agent: {
          ...agent,
          shownSteps: script.steps.length,
          finished: true,
          result: script.result,
        },
      },
    },
    receipt: {
      threadId: id,
      keyLabel: '',
      title: agent.intent === 'merge' ? 'Quarry merged the pull request' : 'Left with Idris for a second look',
      text: 'Marked done. Nothing left this browser.',
    },
  }
}

export function pressOne(inbox: Inbox, id: string): Inbox {
  const thread = threadById(id)
  const run = inbox.byId[id]
  if (!run || run.bucket === 'done') return inbox
  if (run.bucket === 'hidden') return moveTo(inbox, id, 'needs')
  if (thread.agent) {
    if (run.agent && !run.agent.finished) return inbox
    if (run.agent?.finished && run.agent.intent !== 'unknown') return inbox
    return startAgent(inbox, id, thread.agent.suggestions[0] ?? 'Merge it')
  }
  if (!run.draft.trim()) return inbox
  return markDone(inbox, id, run.draft)
}

export function handOff(inbox: Inbox, id: string): Inbox {
  const thread = threadById(id)
  const run = inbox.byId[id]
  if (!thread.handoff || !run || run.handedTo || run.bucket === 'done') return inbox
  return {
    ...inbox,
    byId: {
      ...inbox.byId,
      [id]: {
        ...run,
        bucket: 'done',
        handedTo: thread.handoff.name,
        sentText: run.draft,
      },
    },
    receipt: {
      threadId: id,
      keyLabel: 'H',
      title: `Handed to ${thread.handoff.name}`,
      text: 'The draft and the full thread are attached. Nothing left this browser.',
    },
  }
}

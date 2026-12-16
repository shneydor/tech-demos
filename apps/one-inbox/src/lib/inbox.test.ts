import { describe, expect, test } from 'bun:test'
import { THREADS, threadById } from '../data/workday.ts'
import { BEATS, inboxAtBeat } from './autoplay.ts'
import {
  advanceAgent,
  counts,
  handOff,
  initialInbox,
  intentFor,
  moveTo,
  pressOne,
  primaryLabel,
  setDraft,
  startAgent,
} from './inbox.ts'

describe('thursday desk', () => {
  test('opens with five items that need Rowan, and every hidden row says why', () => {
    const tally = counts(initialInbox())
    expect(tally).toEqual({ needs: 5, worth: 3, later: 3, hidden: 4, done: 0 })
    const hidden = THREADS.filter((thread) => thread.bucket === 'hidden')
    expect(hidden.length).toBe(4)
    for (const thread of hidden) {
      expect(thread.hiddenWhy && thread.hiddenWhy.length > 12).toBe(true)
    }
    const sources = [...new Set(THREADS.map((thread) => thread.source))].sort()
    expect(sources).toEqual(['agent', 'email', 'github', 'linear', 'slack'])
  })

  test('1 sends the draft, marks it done, and moves to the next item that needs Rowan', () => {
    const sent = pressOne(initialInbox(), 'vellum-cutover')
    expect(sent.byId['vellum-cutover'].bucket).toBe('done')
    expect(sent.byId['vellum-cutover'].sentText?.startsWith('Mara — yes.')).toBe(true)
    expect(sent.selectedId).toBe('four-week-ask')
    expect(sent.receipt?.keyLabel).toBe('1')
    expect(pressOne(sent, 'vellum-cutover')).toBe(sent)
  })

  test('an edited draft is what gets marked sent', () => {
    const edited = setDraft(
      initialInbox(),
      'vellum-cutover',
      'Mara — confirming the ten-day window in cell North.',
    )
    const sent = pressOne(edited, 'vellum-cutover')
    expect(sent.byId['vellum-cutover'].sentText).toBe(
      'Mara — confirming the ten-day window in cell North.',
    )
  })

  test('moving a note teaches where that kind of message goes', () => {
    const moved = moveTo(initialInbox(), 'pastry', 'hidden')
    expect(moved.byId.pastry.bucket).toBe('hidden')
    expect(moved.learned).toEqual([
      {
        kind: 'floor-social',
        kindLabel: 'Floor chat',
        bucket: 'hidden',
        example: 'Friday bun sheet',
      },
    ])
    const again = moveTo(moved, 'pastry', 'worth')
    expect(again.learned).toHaveLength(1)
    expect(again.learned[0]?.bucket).toBe('worth')
    expect(moveTo(again, 'pastry', 'done')).toBe(again)
  })

  test('Merge it walks the step log and records the result', () => {
    let inbox = startAgent(initialInbox(), 'quarry-retries', 'Merge it')
    expect(inbox.byId['quarry-retries'].agent?.intent).toBe('merge')
    expect(inbox.byId['quarry-retries'].bucket).toBe('needs')
    inbox = advanceAgent(inbox, 'quarry-retries')
    inbox = advanceAgent(inbox, 'quarry-retries')
    expect(inbox.byId['quarry-retries'].agent?.finished).toBe(false)
    inbox = advanceAgent(inbox, 'quarry-retries')
    const run = inbox.byId['quarry-retries']
    expect(run.agent?.finished).toBe(true)
    expect(run.agent?.shownSteps).toBe(3)
    expect(run.agent?.result).toContain('Thirty-six')
    expect(run.bucket).toBe('done')
    expect(inbox.selectedId).toBe('vellum-cutover')
  })

  test('an unknown instruction runs nothing and does not mark the item done', () => {
    const inbox = startAgent(initialInbox(), 'quarry-retries', 'Write a poem about cells')
    const run = inbox.byId['quarry-retries']
    expect(run.agent?.intent).toBe('unknown')
    expect(run.agent?.result).toContain('Say which')
    expect(run.bucket).toBe('needs')
    expect(advanceAgent(inbox, 'quarry-retries').byId['quarry-retries'].bucket).toBe('needs')
  })

  test('Leave it for Idris holds the branch', () => {
    let inbox = startAgent(initialInbox(), 'quarry-retries', 'Leave it for Idris')
    expect(intentFor('Leave it for Idris')).toBe('hold')
    inbox = advanceAgent(inbox, 'quarry-retries')
    inbox = advanceAgent(inbox, 'quarry-retries')
    expect(inbox.byId['quarry-retries'].agent?.result).toContain('Idris')
    expect(inbox.byId['quarry-retries'].bucket).toBe('done')
  })

  test('handing a thread over keeps the draft and names the teammate', () => {
    const inbox = handOff(initialInbox(), 'kite-slide')
    const run = inbox.byId['kite-slide']
    expect(run.handedTo).toBe('Leah Okonkwo')
    expect(run.bucket).toBe('done')
    expect(run.sentText).toBe(threadById('kite-slide').draft)
    expect(inbox.receipt?.text).toContain('full thread')
    expect(handOff(inbox, 'kite-slide')).toBe(inbox)
  })

  test('day 5 of the memo is the draft on the card', () => {
    const elena = threadById('elena-memo')
    expect(elena.days?.map((day) => day.day)).toEqual(['Day 1', 'Day 3', 'Day 5'])
    expect(elena.days?.[0]?.note).toBe('You rewrote it')
    expect(elena.days?.[1]?.note).toBe('You changed a few words')
    expect(elena.days?.[2]?.note).toBe('Sent as drafted')
    expect(elena.days?.[2]?.text).toBe(elena.draft)
  })

  test('1 on a hidden row brings it to Needs you', () => {
    const inbox = pressOne(initialInbox(), 'receipt')
    expect(inbox.byId.receipt.bucket).toBe('needs')
    expect(inbox.learned[0]?.kindLabel).toBe('Receipts')
    expect(primaryLabel(threadById('receipt'), inbox.byId.receipt)).toBe('Got it')
  })

  test('autoplay visits send, the agent log, hidden, learning, a move, and a hand-off', () => {
    const ids = BEATS.map((beat) => beat.id)
    expect(ids).toEqual([
      'overview',
      'draft',
      'approve',
      'slack',
      'quarry',
      'words',
      'start',
      'step-tests',
      'step-merge',
      'step-build',
      'result',
      'hidden',
      'days',
      'pastry',
      'learn-move',
      'handoff-open',
      'handoff-do',
      'end',
    ])
    const end = inboxAtBeat(BEATS.length - 1)
    expect(end.byId['vellum-cutover'].sentText?.startsWith('Mara')).toBe(true)
    expect(end.byId['quarry-retries'].agent?.finished).toBe(true)
    expect(end.byId['quarry-retries'].agent?.result).toContain('Thirty-six')
    expect(end.byId.pastry.bucket).toBe('hidden')
    expect(end.learned.some((rule) => rule.kind === 'floor-social' && rule.bucket === 'hidden')).toBe(
      true,
    )
    expect(end.byId['kite-slide'].handedTo).toBe('Leah Okonkwo')
    expect(end.selectedId).toBe('four-week-ask')
    const hiddenBeat = BEATS.find((beat) => beat.id === 'hidden')
    expect(hiddenBeat?.filter).toBe('hidden')
    expect(BEATS.reduce((sum, beat) => sum + beat.holdMs, 0)).toBeLessThan(45_000)
  })
})

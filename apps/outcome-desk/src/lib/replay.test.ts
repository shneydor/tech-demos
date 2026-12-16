import { describe, expect, test } from 'bun:test'
import {
  CHAT_TURNS,
  HANDOFF_MINUTES,
  JUDGMENT_MINUTES,
  PREFILLED_OUTCOME,
  YARDSTICK_HOURS_PER_10_MIN,
  artifactFor,
  artifactText,
  chatAttentionMinutes,
  chatWorkMinutes,
  deskAttentionMinutes,
  deskStream,
  deskWorkMinutes,
  hoursPerTenMinutes,
  replyForTurn,
  workHours,
} from './replay.ts'

const approveAll = [
  { id: 'lead' as const, choice: 'approve' as const, note: '' },
  { id: 'renewal' as const, choice: 'approve' as const, note: '' },
  { id: 'hold' as const, choice: 'approve' as const, note: '' },
]

describe('yardstick', () => {
  test('no attention has no rate', () => {
    expect(hoursPerTenMinutes(1, 0)).toBeNull()
    expect(hoursPerTenMinutes(0, 0)).toBeNull()
  })

  test('six chat prompts land on 1.0 hour of work per 10 minutes', () => {
    const prompts = CHAT_TURNS.length
    const minutes = chatAttentionMinutes(prompts)
    const hours = workHours(chatWorkMinutes(prompts))
    expect(minutes).toBe(12)
    expect(chatWorkMinutes(prompts)).toBe(72)
    expect(hoursPerTenMinutes(hours, minutes)).toBe(1)
    expect(hoursPerTenMinutes(hours, minutes)).toBeLessThan(YARDSTICK_HOURS_PER_10_MIN)
  })

  test('approving every call lands on the yardstick', () => {
    const minutes = deskAttentionMinutes(true, approveAll)
    const hours = workHours(deskWorkMinutes())
    expect(deskWorkMinutes()).toBe(180)
    expect(minutes).toBe(HANDOFF_MINUTES + JUDGMENT_MINUTES.approve * 3)
    expect(minutes).toBe(3)
    expect(hoursPerTenMinutes(hours, minutes)).toBe(YARDSTICK_HOURS_PER_10_MIN)
  })

  test('a rewrite spends more attention and falls under the tick', () => {
    const decisions = [
      { id: 'lead' as const, choice: 'change' as const, note: 'Lead with the renewal.' },
      { id: 'renewal' as const, choice: 'approve' as const, note: '' },
      { id: 'hold' as const, choice: 'reject' as const, note: '' },
    ]
    const minutes = deskAttentionMinutes(true, decisions)
    const hours = workHours(deskWorkMinutes())
    expect(minutes).toBe(3.5)
    const rate = hoursPerTenMinutes(hours, minutes)
    expect(rate).toBe(8.6)
    expect(rate).toBeLessThan(YARDSTICK_HOURS_PER_10_MIN)
  })

  test('attention stays at the handoff until a judgment is made', () => {
    expect(deskAttentionMinutes(false, [])).toBe(0)
    expect(deskAttentionMinutes(true, [])).toBe(HANDOFF_MINUTES)
  })
})

describe('scripts', () => {
  test('chat replies follow the script and then stop producing work', () => {
    expect(replyForTurn(0).workMinutes).toBe(CHAT_TURNS[0].workMinutes)
    expect(replyForTurn(CHAT_TURNS.length).workMinutes).toBe(0)
    expect(replyForTurn(99).text.toLowerCase()).toContain('finished')
  })

  test('rejecting the lead changes the risk card', () => {
    const approved = artifactText(
      artifactFor('risks', PREFILLED_OUTCOME, [{ id: 'lead', choice: 'approve', note: '' }]),
    )
    const rejected = artifactText(
      artifactFor('risks', PREFILLED_OUTCOME, [{ id: 'lead', choice: 'reject', note: '' }]),
    )
    expect(approved).toContain('You approved the Savannah lead')
    expect(rejected).toContain('You rejected the Savannah lead')
    expect(rejected.includes('You approved the Savannah lead')).toBe(false)
  })

  test('a changed lead is quoted on the risk card', () => {
    const changed = artifactText(
      artifactFor('risks', PREFILLED_OUTCOME, [
        { id: 'lead', choice: 'change', note: 'Lead with the renewal.' },
      ]),
    )
    expect(changed).toContain('Lead with the renewal.')
  })

  test('the brief quotes the outcome the visitor wrote', () => {
    const brief = artifactText(artifactFor('brief', 'Get me ready for Harborline.', []))
    expect(brief).toContain('Get me ready for Harborline.')
  })

  test('the stream shows finished steps and keeps the current judgment off the pile', () => {
    const stream = deskStream(3, PREFILLED_OUTCOME, [approveAll[0]])
    expect(stream.map((item) => item.kind)).toEqual(['artifact', 'artifact', 'decision'])
    const working = deskStream(2, PREFILLED_OUTCOME, [])
    expect(working).toHaveLength(2)
    expect(working.every((item) => item.kind === 'artifact')).toBe(true)
  })
})

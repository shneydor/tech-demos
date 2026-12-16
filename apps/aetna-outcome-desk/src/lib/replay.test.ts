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
  closingLine,
  deskAttentionMinutes,
  deskStream,
  deskWorkMinutes,
  hoursPerTenMinutes,
  replyForTurn,
  workHours,
  type Decision,
} from './replay.ts'

const approveAll: Decision[] = [
  { id: 'owner', choice: 'approve', note: '' },
  { id: 'slice', choice: 'approve', note: '' },
  { id: 'review', choice: 'approve', note: '' },
]

describe('yardstick', () => {
  test('no attention has no rate', () => {
    expect(hoursPerTenMinutes(1, 0)).toBeNull()
    expect(hoursPerTenMinutes(0, 0)).toBeNull()
  })

  test('four chat prompts land on 1.0 hour of work per 10 minutes', () => {
    const prompts = CHAT_TURNS.length
    const minutes = chatAttentionMinutes(prompts)
    const hours = workHours(chatWorkMinutes(prompts))
    expect(prompts).toBe(4)
    expect(minutes).toBe(8)
    expect(chatWorkMinutes(prompts)).toBe(48)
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
    const decisions: Decision[] = [
      { id: 'owner', choice: 'change', note: 'Ask medical affairs to own the workflow.' },
      { id: 'slice', choice: 'approve', note: '' },
      { id: 'review', choice: 'reject', note: '' },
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
  test('the prefilled outcome is the Aetna review sentence', () => {
    expect(PREFILLED_OUTCOME).toBe(
      'Turn the Aetna Health clinical-study approval request into a solution proposal I can take to review.',
    )
  })

  test('chat replies follow the script and then stop producing work', () => {
    expect(replyForTurn(0).text).toContain('Aetna Health, New York')
    expect(replyForTurn(0).text).toContain('2 to 5 hours')
    expect(replyForTurn(0).text.toLowerCase()).not.toContain('example data')
    expect(replyForTurn(1).text).toContain('Example data')
    expect(replyForTurn(0).workMinutes).toBe(CHAT_TURNS[0].workMinutes)
    expect(replyForTurn(CHAT_TURNS.length).workMinutes).toBe(0)
    expect(replyForTurn(99).text.toLowerCase()).toContain('finished')
  })

  test('rejecting the owner changes the risk card', () => {
    const approved = artifactText(artifactFor('risks', PREFILLED_OUTCOME, [approveAll[0]]))
    const rejected = artifactText(
      artifactFor('risks', PREFILLED_OUTCOME, [{ id: 'owner', choice: 'reject', note: '' }]),
    )
    expect(approved).toContain('You named the Chief Marketing MD as the workflow owner')
    expect(rejected).toContain('clinical operations or medical affairs')
    expect(rejected).toContain('sponsor who agreed')
    expect(rejected.includes('You named the Chief Marketing MD as the workflow owner')).toBe(false)
  })

  test('a changed owner line is quoted on the risk card', () => {
    const changed = artifactText(
      artifactFor('risks', PREFILLED_OUTCOME, [
        { id: 'owner', choice: 'change', note: 'Ask medical affairs to own the workflow.' },
      ]),
    )
    expect(changed).toContain('Ask medical affairs to own the workflow.')
  })

  test('the problem card quotes the outcome and stays on session facts', () => {
    const problem = artifactFor('problem', 'Prepare the Aetna review packet.', [])
    expect(problem.badge).toBe('session')
    const text = artifactText(problem)
    expect(text).toContain('Prepare the Aetna review packet.')
    expect(text).toContain('$500')
    expect(text).toContain('Chief Marketing MD')
    expect(text.toLowerCase()).not.toContain('example data')
  })

  test('the flow card is example data and does not invent a volume', () => {
    const flow = artifactFor('flow', PREFILLED_OUTCOME, [])
    expect(flow.badge).toBe('example')
    const text = artifactText(flow)
    expect(text).toContain('Example data')
    expect(text).toContain('more than 100')
    expect(text).not.toMatch(/\d+\s+cities/)
    expect(text.toLowerCase()).not.toContain('annual')
  })

  test('the first-slice call changes the outline', () => {
    const approved = artifactText(
      artifactFor('outline', PREFILLED_OUTCOME, [
        { id: 'owner', choice: 'approve', note: '' },
        { id: 'slice', choice: 'approve', note: '' },
      ]),
    )
    const rejected = artifactText(
      artifactFor('outline', PREFILLED_OUTCOME, [
        { id: 'owner', choice: 'approve', note: '' },
        { id: 'slice', choice: 'reject', note: '' },
      ]),
    )
    expect(approved).toContain('Doctor recruiting waits for a later slice.')
    expect(rejected).toContain('keep doctor recruiting in the first slice')
    expect(rejected.includes('Doctor recruiting waits for a later slice.')).toBe(false)
  })

  test('the packet leaves studies per year unanswered', () => {
    const ready = artifactFor('packet', PREFILLED_OUTCOME, approveAll)
    expect(ready.badge).toBe('mixed')
    const text = artifactText(ready)
    expect(text).toContain('ready for an internal review')
    expect(text).toContain('studies per year')
    expect(text).toContain('still blank')
    expect(text).not.toMatch(/\d[\d,]*\s+studies/)
    expect(text.toLowerCase()).not.toContain('annual')
    expect(text).toContain('Example data')

    const held = artifactText(
      artifactFor('packet', PREFILLED_OUTCOME, [
        { id: 'owner', choice: 'approve', note: '' },
        { id: 'slice', choice: 'approve', note: '' },
        { id: 'review', choice: 'reject', note: '' },
      ]),
    )
    expect(held).toContain('not marked review-ready')
    expect(held).not.toMatch(/\d[\d,]*\s+studies/)
    expect(closingLine(approveAll)).toContain('review packet is on the desk')
    expect(
      closingLine([
        { id: 'owner', choice: 'approve', note: '' },
        { id: 'slice', choice: 'reject', note: '' },
        { id: 'review', choice: 'reject', note: '' },
      ]),
    ).toContain('not marked review-ready')
  })

  test('the stream shows finished steps and keeps the current judgment off the pile', () => {
    const stream = deskStream(3, PREFILLED_OUTCOME, [approveAll[0]])
    expect(stream.map((item) => item.kind)).toEqual(['artifact', 'artifact', 'decision'])
    const working = deskStream(2, PREFILLED_OUTCOME, [])
    expect(working).toHaveLength(2)
    expect(working.every((item) => item.kind === 'artifact')).toBe(true)
  })
})

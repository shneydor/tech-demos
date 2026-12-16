import {
  barPercent,
  formatHours,
  formatMinutes,
  formatRate,
  hoursPerTenMinutes,
  workHours,
  YARDSTICK_TICK_PERCENT,
} from '../lib/replay.ts'

type Side = {
  name: string
  detail: string
  minutes: number
  workMinutes: number
  tone: 'chat' | 'desk'
}

type MeterProps = {
  chatPrompts: number
  chatMinutes: number
  chatWorkMinutes: number
  deskJudgments: number
  deskMinutes: number
  deskWorkMinutes: number
}

function sentence(chat: Side, desk: Side): string {
  const chatRate = hoursPerTenMinutes(workHours(chat.workMinutes), chat.minutes)
  const deskRate = hoursPerTenMinutes(workHours(desk.workMinutes), desk.minutes)
  if (chatRate == null && deskRate == null) {
    return 'Send a prompt, or hand off the outcome. The bars fill from the script, not from a clock.'
  }
  if (chatRate != null && deskRate != null) {
    return `Same request. The chat produces ${chatRate.toFixed(1)} hours of work per 10 minutes. The desk produces ${deskRate.toFixed(1)}.`
  }
  if (chatRate != null) {
    return `The chat is at ${chatRate.toFixed(1)} hours of work per 10 minutes. The desk starts when you hand off the outcome.`
  }
  return `The desk is at ${deskRate!.toFixed(1)} hours of work per 10 minutes. The chat starts when you send a prompt.`
}

function Track({ side }: { side: Side }) {
  const hours = workHours(side.workMinutes)
  const rate = hoursPerTenMinutes(hours, side.minutes)
  const width = barPercent(rate)
  const label =
    rate == null
      ? `${side.name}: no attention yet`
      : `${side.name}: ${formatRate(rate)} of illustrative work, from ${formatMinutes(side.minutes)} of attention`
  return (
    <div className={`track track-${side.tone}`}>
      <div className="track-name">
        <span>{side.name}</span>
        <span>{side.detail}</span>
      </div>
      <div className="bar" role="img" aria-label={label}>
        <span className={`fill fill-${side.tone}`} style={{ width: `${width}%` }} />
        <span className="tick" style={{ left: `${YARDSTICK_TICK_PERCENT}%` }}>
          <span className="tick-label">10h</span>
        </span>
      </div>
      <p className="track-nums">
        <span>
          {side.minutes > 0 ? formatMinutes(side.minutes) : '0 min'} attention
          <span aria-hidden="true"> → </span>
          {formatHours(hours)} work
        </span>
        <span className="rate">{formatRate(rate)}</span>
      </p>
    </div>
  )
}

export function Meter({
  chatPrompts,
  chatMinutes,
  chatWorkMinutes,
  deskJudgments,
  deskMinutes,
  deskWorkMinutes,
}: MeterProps) {
  const chat: Side = {
    name: "Today's chat",
    detail: chatPrompts === 1 ? '1 prompt' : `${chatPrompts} prompts`,
    minutes: chatMinutes,
    workMinutes: chatWorkMinutes,
    tone: 'chat',
  }
  const desk: Side = {
    name: 'Outcome desk',
    detail: deskJudgments === 1 ? '1 judgment' : `${deskJudgments} judgments`,
    minutes: deskMinutes,
    workMinutes: deskWorkMinutes,
    tone: 'desk',
  }
  return (
    <section className="meter" aria-label="Illustrative comparison">
      <div className="meter-head">
        <h2>
          Yardstick <span className="yard-mark">10h</span>
        </h2>
        <p>
          The brass tick is 10 hours of work for every 10 minutes of attention. Illustrative, from the script —
          not measured productivity.
        </p>
      </div>
      <Track side={chat} />
      <Track side={desk} />
      <p className="meter-sentence">{sentence(chat, desk)}</p>
    </section>
  )
}

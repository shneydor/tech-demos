import { NOW_ISO } from '@/data/story.ts'

export const NOW_MS = Date.parse(NOW_ISO)

const dayFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
})

const timeFormat = new Intl.DateTimeFormat('en-GB', {
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZone: 'UTC',
})

export function formatDay(ms: number): string {
  return dayFormat.format(ms)
}

export function formatStamp(iso: string): string {
  const ms = Date.parse(iso)
  return `${formatDay(ms)}, ${timeFormat.format(ms)} UTC`
}

export function isNow(ms: number): boolean {
  return ms >= NOW_MS - 1000
}

export function asOfPhrase(ms: number): string {
  if (isNow(ms)) return 'as of now'
  return `as of ${formatDay(ms)}`
}

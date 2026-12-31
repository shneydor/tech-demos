import type { NetworkId } from './networks.ts'
import type { Variation } from './variations.ts'

export const DAYS = 7

export interface DayStats {
  day: number
  impressions: number
  reactions: number
  comments: number
  clicks: number
}

export type Totals = Omit<DayStats, 'day'>

export interface SampleResult {
  variation: Variation
  days: DayStats[]
  totals: Totals
}

type Range = [number, number]

// Invented ranges that keep the chart readable. They are not benchmarks for these networks.
const PROFILES: Record<
  NetworkId,
  { firstDay: Range; decay: Range; reactions: Range; comments: Range; clicks: Range }
> = {
  linkedin: { firstDay: [900, 1900], decay: [0.68, 0.84], reactions: [0.015, 0.035], comments: [0.003, 0.009], clicks: [0.01, 0.028] },
  x: { firstDay: [1400, 3200], decay: [0.52, 0.72], reactions: [0.01, 0.028], comments: [0.002, 0.007], clicks: [0.006, 0.02] },
  reddit: { firstDay: [1100, 2800], decay: [0.5, 0.7], reactions: [0.02, 0.045], comments: [0.006, 0.018], clicks: [0.008, 0.024] },
  tiktok: { firstDay: [2400, 6200], decay: [0.66, 0.9], reactions: [0.03, 0.07], comments: [0.003, 0.01], clicks: [0.004, 0.014] },
}

export function hash(text: string): number {
  let value = 0x811c9dc5
  for (let index = 0; index < text.length; index += 1) {
    value = Math.imul(value ^ text.charCodeAt(index), 0x01000193)
  }
  return value >>> 0
}

function seededRandom(seed: number): () => number {
  let state = seed
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function engagementRate(stats: Totals): number {
  if (stats.impressions === 0) return 0
  return (stats.reactions + stats.comments + stats.clicks) / stats.impressions
}

export function sampleResult(network: NetworkId, variation: Variation): SampleResult {
  const random = seededRandom(hash(`${network}|${variation.id}|${variation.text}`))
  const between = ([min, max]: Range) => min + random() * (max - min)
  const jitter = () => between([0.82, 1.18])
  const profile = PROFILES[network]

  const firstDay = between(profile.firstDay)
  const decay = between(profile.decay)
  const rates = {
    reactions: between(profile.reactions),
    comments: between(profile.comments),
    clicks: between(profile.clicks),
  }

  const days = Array.from({ length: DAYS }, (_, index): DayStats => {
    const impressions = Math.round(firstDay * decay ** index * jitter())
    return {
      day: index + 1,
      impressions,
      reactions: Math.round(impressions * rates.reactions * jitter()),
      comments: Math.round(impressions * rates.comments * jitter()),
      clicks: Math.round(impressions * rates.clicks * jitter()),
    }
  })

  const totals: Totals = { impressions: 0, reactions: 0, comments: 0, clicks: 0 }
  for (const day of days) {
    totals.impressions += day.impressions
    totals.reactions += day.reactions
    totals.comments += day.comments
    totals.clicks += day.clicks
  }
  return { variation, days, totals }
}

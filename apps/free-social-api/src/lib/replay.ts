import replayFile from '../data/replay.json' with { type: 'json' }
import { creatorFromOutput, postsFromOutput, type CreatorCard, type Platform, type PostCard } from './present.ts'

export interface RecordedRun {
  endpoint: string
  recordedOn: string
  requestInput: Record<string, unknown>
  httpStatus: number
  monidStatus: string | null
  errorMessage: string | null
  output: unknown
}

export interface RadarRecording {
  kind: 'radar'
  id: string
  topic: string
  note?: string
  reddit: RecordedRun
  tiktok: RecordedRun
  youtube: RecordedRun
  creators: RecordedRun[]
  transcript: RecordedRun | null
}

export interface MentionSide {
  name: string
  reddit: RecordedRun
  tiktok: RecordedRun
  youtube: RecordedRun
}

export interface MentionsRecording {
  kind: 'mentions'
  id: string
  note?: string
  left: MentionSide
  right: MentionSide
}

export interface ReplayFile {
  recordedOn: string
  banner: string
  radars: RadarRecording[]
  mentions: MentionsRecording[]
}

const replay = replayFile as ReplayFile

export function replayBanner(): string {
  return replay.banner
}

export function recordedOn(): string {
  return replay.recordedOn
}

export function radarTopics(): RadarRecording[] {
  return replay.radars
}

export function mentionPairs(): MentionsRecording[] {
  return replay.mentions
}

export function findMentionPair(left: string, right: string): { pair: MentionsRecording; swapped: boolean } | null {
  const a = normalizeQuery(left)
  const b = normalizeQuery(right)
  if (!a || !b) return null
  for (const pair of replay.mentions) {
    const leftName = normalizeQuery(pair.left.name)
    const rightName = normalizeQuery(pair.right.name)
    if (a === leftName && b === rightName) return { pair, swapped: false }
    if (a === rightName && b === leftName) return { pair, swapped: true }
  }
  return null
}

export function normalizeQuery(value: string): string {
  return value.trim().replace(/\s+/g, ' ').toLowerCase()
}

export function findRadar(topic: string): RadarRecording | null {
  const key = normalizeQuery(topic)
  if (!key) return null
  return replay.radars.find((item) => normalizeQuery(item.topic) === key) ?? null
}

export interface PlatformColumn {
  platform: Platform
  endpoint: string
  httpStatus: number
  errorMessage: string | null
  posts: PostCard[]
}

export function radarColumns(recording: RadarRecording): PlatformColumn[] {
  return (['reddit', 'tiktok', 'youtube'] as const).map((platform) => {
    const run = recording[platform]
    const ok = run.httpStatus >= 200 && run.httpStatus < 300
    return {
      platform,
      endpoint: run.endpoint,
      httpStatus: run.httpStatus,
      errorMessage: ok ? null : run.errorMessage,
      posts: ok ? postsFromOutput(platform, run.output) : [],
    }
  })
}

export function radarCreators(recording: RadarRecording): CreatorCard[] {
  const cards: CreatorCard[] = []
  for (const run of recording.creators) {
    if (run.httpStatus < 200 || run.httpStatus >= 300) continue
    const platform = platformFromEndpoint(run.endpoint)
    if (!platform) continue
    const card = creatorFromOutput(platform, run.output)
    if (card) cards.push(card)
  }
  return cards
}

export function transcriptHook(recording: RadarRecording): { text: string; endpoint: string } | null {
  const run = recording.transcript
  if (!run || run.httpStatus < 200 || run.httpStatus >= 300) return null
  const output = run.output
  if (!output || typeof output !== 'object') return null
  const text = 'text' in output && typeof output.text === 'string' ? output.text : null
  if (!text?.trim()) return null
  const cleaned = text.trim().replace(/^(>>\s*)+/, '')
  const sentence = cleaned.split(/(?<=[.!?])\s/)[0]?.trim() ?? cleaned
  return { text: sentence, endpoint: run.endpoint }
}

export function platformFromEndpoint(endpoint: string): Platform | null {
  if (endpoint.includes('/reddit/')) return 'reddit'
  if (endpoint.includes('/tiktok/')) return 'tiktok'
  if (endpoint.includes('/youtube/')) return 'youtube'
  return null
}

export function hasRecordings(): boolean {
  return replay.radars.length > 0
}

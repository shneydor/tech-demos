export type Platform = 'reddit' | 'tiktok' | 'youtube'

export interface PostCard {
  platform: Platform
  title: string
  author: string | null
  url: string | null
  thumbnailUrl: string | null
  metricLabel: string
  metric: number | null
  extra: string | null
  hook: string | null
  postedAt: string | null
}

export interface CreatorStat {
  label: string
  value: string
}

export interface CreatorCard {
  platform: Platform
  handle: string
  displayName: string | null
  url: string | null
  bio: string | null
  avatarUrl: string | null
  stats: CreatorStat[]
}

const SEARCH_LIST_KEYS = ['posts', 'videos', 'items', 'results', 'data'] as const

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function finiteNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  return null
}

/** First line of caption, title, or transcript text. Null when the API sent nothing. */
export function hookFromText(text: unknown): string | null {
  if (typeof text !== 'string') return null
  const line = text.trim().split('\n')[0]?.trim() ?? ''
  if (!line) return null
  const sentence = line.split(/(?<=[.!?])\s/)[0]?.trim() ?? line
  if (sentence.length <= 220) return sentence
  return `${sentence.slice(0, 217).trimEnd()}…`
}

export function extractSearchItems(output: unknown): Record<string, unknown>[] {
  if (Array.isArray(output)) return output.filter(isRecord)
  if (!isRecord(output)) return []
  for (const key of SEARCH_LIST_KEYS) {
    const candidate = output[key]
    if (Array.isArray(candidate)) return candidate.filter(isRecord)
  }
  return []
}

function stringField(item: Record<string, unknown>, ...keys: string[]): string | null {
  for (const key of keys) {
    const value = item[key]
    if (typeof value === 'string' && value.trim()) return value.trim()
  }
  return null
}

function authorName(item: Record<string, unknown>): string | null {
  const author = item.author
  if (typeof author === 'string' && author.trim()) return author.trim()
  if (isRecord(author)) {
    return stringField(author, 'handle', 'displayName', 'name', 'username')
  }
  return stringField(item, 'channel', 'handle')
}

function metricFor(platform: Platform, item: Record<string, unknown>): { label: string; value: number | null } {
  if (platform === 'reddit') return { label: 'Score', value: finiteNumber(item.likes) }
  return { label: 'Views', value: finiteNumber(item.views) }
}

export function postFromItem(platform: Platform, item: Record<string, unknown>): PostCard {
  const metric = metricFor(platform, item)
  const comments = finiteNumber(item.comments)
  const likes = finiteNumber(item.likes)
  let extra: string | null = null
  if (platform === 'reddit' && comments !== null) extra = `${formatCount(comments)} comments`
  else if (platform !== 'reddit' && likes !== null) extra = `${formatCount(likes)} likes`
  const explicitTitle = stringField(item, 'title')
  const hook = hookFromText(item.text)
  const title = explicitTitle ?? hook ?? 'Untitled'
  return {
    platform,
    title,
    author: authorName(item),
    url: stringField(item, 'url'),
    thumbnailUrl: stringField(item, 'thumbnailUrl'),
    metricLabel: metric.label,
    metric: metric.value,
    extra,
    hook: explicitTitle && hook && hook !== explicitTitle ? hook : null,
    postedAt: stringField(item, 'postedAt'),
  }
}

export function postsFromOutput(platform: Platform, output: unknown): PostCard[] {
  return extractSearchItems(output)
    .map((item) => postFromItem(platform, item))
    .sort(comparePosts)
}

function comparePosts(a: PostCard, b: PostCard): number {
  if (a.metric === null && b.metric === null) return 0
  if (a.metric === null) return 1
  if (b.metric === null) return -1
  return b.metric - a.metric
}

export function formatCount(value: number): string {
  const abs = Math.abs(value)
  if (abs >= 1_000_000) {
    const scaled = value / 1_000_000
    return `${trimOneDecimal(scaled)}M`
  }
  if (abs >= 10_000) {
    const scaled = value / 1_000
    return `${trimOneDecimal(scaled)}K`
  }
  return new Intl.NumberFormat('en-US').format(value)
}

function trimOneDecimal(value: number): string {
  const fixed = value.toFixed(1)
  return fixed.endsWith('.0') ? fixed.slice(0, -2) : fixed
}

export function formatWhen(iso: string | null): string | null {
  if (!iso) return null
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date)
}

function stat(label: string, value: unknown, asCount = true): CreatorStat | null {
  const number = finiteNumber(value)
  if (number === null) {
    if (typeof value === 'string' && value.trim()) return { label, value: value.trim() }
    return null
  }
  return { label, value: asCount ? formatCount(number) : String(number) }
}

/** Profile object from a free user/channel/profile endpoint. */
export function creatorFromOutput(platform: Platform, output: unknown): CreatorCard | null {
  if (!isRecord(output)) return null
  const nested = isRecord(output.profile) ? output.profile : isRecord(output.user) ? output.user : output
  const handle = stringField(nested, 'handle', 'displayName')
  if (!handle) return null
  const stats: CreatorStat[] = []
  if (platform === 'reddit') {
    const karma = stat('Total karma', nested.followers)
    const postKarma = stat('Post karma', nested.postKarma)
    const commentKarma = stat('Comment karma', nested.commentKarma)
    const posts = stat('Posts', nested.posts)
    for (const row of [karma, postKarma, commentKarma, posts]) if (row) stats.push(row)
  } else if (platform === 'tiktok') {
    for (const row of [
      stat('Followers', nested.followers),
      stat('Likes', nested.likes),
      stat('Videos', nested.posts),
      stat('Following', nested.following),
    ]) {
      if (row) stats.push(row)
    }
  } else {
    for (const row of [stat('Subscribers', nested.followers), stat('Videos', nested.posts)]) {
      if (row) stats.push(row)
    }
  }
  return {
    platform,
    handle,
    displayName: stringField(nested, 'displayName'),
    url: stringField(nested, 'url'),
    bio: stringField(nested, 'bio'),
    avatarUrl: stringField(nested, 'avatarUrl'),
    stats,
  }
}

export function mentionCount(output: unknown, httpStatus: number): number | null {
  if (httpStatus === 404) return 0
  if (httpStatus < 200 || httpStatus >= 300) return null
  return extractSearchItems(output).length
}

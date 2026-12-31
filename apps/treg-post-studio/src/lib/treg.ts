import type { NetworkId } from './networks.ts'

export const TREG_ORIGIN = 'https://treg.to'
export const MAX_POSTS = 4
const MAX_COST_USD = '0.01'
const TIMEOUT_MS = 60_000

export interface PostRef {
  network: NetworkId
  url: string
  /** What the endpoint takes: the post id on X, the URL elsewhere. */
  target: string
}

/** null means the endpoint did not return that number. */
export interface PostStats {
  views: number | null
  likes: number | null
  comments: number | null
  shares: number | null
}

interface Lookup {
  id: string
  request: (target: string) => { query: Record<string, string>; body?: unknown }
  parse: (body: unknown) => PostStats | null
}

const field = (value: unknown, ...path: (string | number)[]): unknown =>
  path.reduce<unknown>(
    (current, key) =>
      typeof current === 'object' && current !== null
        ? (current as Record<string | number, unknown>)[key]
        : undefined,
    value,
  )

function count(value: unknown): number | null {
  const number = typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : value
  return typeof number === 'number' && Number.isFinite(number) && number >= 0 ? number : null
}

function sum(...values: (number | null)[]): number | null {
  const known = values.filter((value) => value !== null)
  return known.length > 0 ? known.reduce((total, value) => total + value, 0) : null
}

function stats(values: PostStats): PostStats | null {
  return Object.values(values).some((value) => value !== null) ? values : null
}

/**
 * The only TREG endpoints this app can call. All are read-only.
 * Shapes come from https://treg.to/catalog/endpoints/<id>, see PLAN.md.
 */
export const LOOKUPS: Record<NetworkId, Lookup> = {
  x: {
    id: 'getxapi.x.post.detail',
    request: (id) => ({ query: { id } }),
    parse: (body) =>
      stats({
        // The published example reports 0 views for a post with 325,637 likes.
        views: count(field(body, 'data', 'viewCount')) || null,
        likes: count(field(body, 'data', 'likeCount')),
        comments: count(field(body, 'data', 'replyCount')),
        shares: sum(
          count(field(body, 'data', 'retweetCount')),
          count(field(body, 'data', 'quoteCount')),
        ),
      }),
  },
  linkedin: {
    id: 'harvestapi.linkedin.post.get',
    request: (url) => ({ query: { url } }),
    parse: (body) =>
      stats({
        views: null,
        likes: count(field(body, 'element', 'engagement', 'likes')),
        comments: count(field(body, 'element', 'engagement', 'comments')),
        shares: count(field(body, 'element', 'engagement', 'shares')),
      }),
  },
  reddit: {
    id: 'brightdata.reddit-posts',
    request: (url) => ({
      query: { dataset_id: 'gd_lvz8ah06191smkebj4', format: 'json' },
      body: [{ url }],
    }),
    parse: (body) =>
      stats({
        views: null,
        likes: count(field(body, 0, 'num_upvotes')),
        comments: count(field(body, 0, 'num_comments')),
        shares: null,
      }),
  },
  tiktok: {
    id: 'unlimitedscrapers.tiktok.video.detail',
    request: (url) => ({ query: { url } }),
    parse: (body) =>
      stats({
        views: count(field(body, 'data', 'stats', 'views')),
        likes: count(field(body, 'data', 'stats', 'likes')),
        comments: count(field(body, 'data', 'stats', 'comments')),
        shares: count(field(body, 'data', 'stats', 'shares')),
      }),
  },
}

export function parsePostUrl(input: string): PostRef | null {
  let parsed: URL
  try {
    parsed = new URL(/^https?:\/\//i.test(input) ? input : `https://${input}`)
  } catch {
    return null
  }
  const host = parsed.hostname.toLowerCase().replace(/^(?:www|m|mobile|old|new)\./, '')
  const path = parsed.pathname.replace(/\/+$/, '')
  const isOn = (domain: string) => host === domain || host.endsWith(`.${domain}`)

  if (host === 'x.com' || host === 'twitter.com') {
    const id = path.match(/\/status\/(\d+)/)?.[1]
    return id ? { network: 'x', url: `https://x.com${path}`, target: id } : null
  }
  if (isOn('linkedin.com') && /^\/(?:posts|feed\/update|pulse)\/[^/]+/.test(path)) {
    const url = `https://www.linkedin.com${path}`
    return { network: 'linkedin', url, target: url }
  }
  if (host === 'reddit.com' && /\/comments\/\w+/.test(path)) {
    const url = `https://www.reddit.com${path}/`
    return { network: 'reddit', url, target: url }
  }
  if (host === 'tiktok.com' && /^\/@[^/]+\/video\/\d+$/.test(path)) {
    const url = `https://www.tiktok.com${path}`
    return { network: 'tiktok', url, target: url }
  }
  return null
}

export function parsePostList(input: string): { posts: PostRef[]; invalid: string[] } {
  const posts: PostRef[] = []
  const invalid: string[] = []
  for (const entry of input.split(/[\s,]+/).filter(Boolean)) {
    const post = parsePostUrl(entry)
    if (!post) invalid.push(entry)
    else if (!posts.some((other) => other.url === post.url)) posts.push(post)
  }
  return { posts, invalid }
}

export function buildLookup(post: PostRef, key: string): { url: string; init: RequestInit } {
  const lookup = LOOKUPS[post.network]
  const { query, body } = lookup.request(post.target)
  const headers: Record<string, string> = {
    'X-Treg-Token': key,
    'X-Treg-Route-Max-Cost': MAX_COST_USD,
  }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  return {
    url: `${TREG_ORIGIN}/call/${lookup.id}?${new URLSearchParams(query)}`,
    init: {
      method: body === undefined ? 'GET' : 'POST',
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: 'no-store',
      credentials: 'omit',
      // A redirect could carry the key to another host.
      redirect: 'error',
      referrerPolicy: 'no-referrer',
    },
  }
}

export type Failure = 'blocked' | 'offline' | 'key' | 'credit' | 'limit' | 'missing' | 'other'

export class LookupError extends Error {
  readonly failure: Failure
  constructor(failure: Failure) {
    super(failure)
    this.failure = failure
  }
}

/** A blocked call and a dead network throw the same error. A keyless opaque request tells them apart. */
async function explainNetworkError(send: typeof fetch): Promise<Failure> {
  try {
    await send(`${TREG_ORIGIN}/favicon.svg`, {
      mode: 'no-cors',
      cache: 'no-store',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      signal: AbortSignal.timeout(10_000),
    })
    return 'blocked'
  } catch {
    return 'offline'
  }
}

function failureForStatus(status: number): Failure {
  if (status === 401) return 'key'
  if (status === 402 || status === 403) return 'credit'
  if (status === 404) return 'missing'
  if (status === 429) return 'limit'
  return 'other'
}

export async function fetchPostStats(
  post: PostRef,
  key: string,
  signal: AbortSignal,
  send: typeof fetch = fetch,
): Promise<PostStats> {
  const { url, init } = buildLookup(post, key)
  let response: Response
  try {
    response = await send(url, {
      ...init,
      signal: AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT_MS)]),
    })
  } catch (error) {
    signal.throwIfAborted()
    if (error instanceof DOMException && error.name === 'TimeoutError') throw new LookupError('other')
    throw new LookupError(await explainNetworkError(send))
  }
  if (!response.ok) throw new LookupError(failureForStatus(response.status))
  // 202 means the provider is still working and the body holds no numbers.
  if (response.status === 202) throw new LookupError('other')
  let body: unknown
  try {
    body = await response.json()
  } catch {
    signal.throwIfAborted()
    throw new LookupError('other')
  }
  const result = LOOKUPS[post.network].parse(body)
  if (!result) throw new LookupError('missing')
  return result
}

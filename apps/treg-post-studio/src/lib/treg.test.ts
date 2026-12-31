import { describe, expect, test } from 'bun:test'
import examples from './fixtures/treg-examples.json'
import { fetchLive, interactions, liveLeader } from './live.ts'
import { buildLookup, LOOKUPS, parsePostList, parsePostUrl, type PostRef } from './treg.ts'

const KEY = 'test-key-123'
const X = parsePostUrl('https://x.com/jack/status/20')!
const TIKTOK = parsePostUrl('https://www.tiktok.com/@khaby.lame/video/7709194461913419038')!
const LINKEDIN = parsePostUrl('https://www.linkedin.com/posts/someone_a-post-activity-123')!
const REDDIT = parsePostUrl('https://www.reddit.com/r/IAmA/comments/z1c9z/title/')!
const ALL = [X, LINKEDIN, REDDIT, TIKTOK]

interface Call {
  url: string
  init: RequestInit
}

function fakeFetch(answer: (url: string) => Response | Error) {
  const calls: Call[] = []
  const send = (async (url: string, init: RequestInit = {}) => {
    calls.push({ url, init })
    const result = answer(url)
    if (result instanceof Error) throw result
    return result
  }) as unknown as typeof fetch
  return { calls, send }
}

const headersOf = (call: Call) => new Headers(call.init.headers)
const run = (posts: PostRef[], send: typeof fetch) =>
  fetchLive(posts, KEY, new AbortController().signal, send, () => new Date('2026-12-31T12:00:00Z'))

describe('parsing TREG published examples', () => {
  const parse = (post: PostRef) =>
    LOOKUPS[post.network].parse(examples[LOOKUPS[post.network].id as keyof typeof examples])

  test('X, where 0 views is treated as unknown', () => {
    expect(parse(X)).toEqual({ views: null, likes: 325637, comments: 19255, shares: 134209 })
  })
  test('LinkedIn', () => {
    expect(parse(LINKEDIN)).toEqual({ views: null, likes: 2795, comments: 986, shares: 189 })
  })
  test('Reddit', () => {
    expect(parse(REDDIT)).toEqual({ views: null, likes: 216186, comments: 22716, shares: null })
  })
  test('TikTok', () => {
    expect(parse(TIKTOK)).toEqual({ views: 5630226, likes: 446019, comments: 8016, shares: 6616 })
  })
  test('answers without numbers are not turned into zeros', () => {
    for (const { parse } of Object.values(LOOKUPS)) {
      for (const body of [null, {}, [], 'text', { status: 404, error: 'not found' }]) {
        expect(parse(body)).toBeNull()
      }
    }
  })
})

describe('post links', () => {
  test('normalizes hosts and drops tracking queries', () => {
    expect(X).toEqual({ network: 'x', url: 'https://x.com/jack/status/20', target: '20' })
    expect(parsePostUrl('mobile.twitter.com/jack/status/20?s=20')).toEqual(X)
    expect(parsePostUrl('https://old.reddit.com/r/IAmA/comments/z1c9z/title?utm=1')).toEqual(REDDIT)
    expect(parsePostUrl('https://il.linkedin.com/posts/someone_a-post-activity-123')).toEqual(LINKEDIN)
  })
  test('rejects profiles, other sites, and lookalike hosts', () => {
    for (const bad of [
      'https://x.com/jack',
      'https://example.com/jack/status/20',
      'https://x.com.example.com/jack/status/20',
      'https://notlinkedin.com/posts/abc',
      'javascript:alert(1)',
      'hello',
    ]) {
      expect(parsePostUrl(bad)).toBeNull()
    }
  })
  test('splits a list, removes repeats, and reports bad entries', () => {
    const { posts, invalid } = parsePostList(`${X.url}\n${X.url}?s=1, ${TIKTOK.url}\nnope`)
    expect(posts).toEqual([X, TIKTOK])
    expect(invalid).toEqual(['nope'])
  })
})

describe('requests', () => {
  test('only the four read endpoints can be called', () => {
    expect(ALL.map((post) => new URL(buildLookup(post, KEY).url).pathname)).toEqual([
      '/call/getxapi.x.post.detail',
      '/call/harvestapi.linkedin.post.get',
      '/call/brightdata.reddit-posts',
      '/call/unlimitedscrapers.tiktok.video.detail',
    ])
  })
  test('the key travels only in the header, only to treg.to', () => {
    for (const post of ALL) {
      const { url, init } = buildLookup(post, KEY)
      expect(new URL(url).origin).toBe('https://treg.to')
      expect(url).not.toContain(KEY)
      expect(String(init.body)).not.toContain(KEY)
      expect(new Headers(init.headers).get('X-Treg-Token')).toBe(KEY)
      expect(new Headers(init.headers).get('X-Treg-Route-Max-Cost')).toBe('0.01')
      expect(init.redirect).toBe('error')
    }
  })
})

describe('live lookups', () => {
  const reply = (url: string) => Response.json(examples[new URL(url).pathname.slice(6) as keyof typeof examples])

  test('returns numbers, the fetch time, and a leader', async () => {
    const outcome = await run(ALL, fakeFetch(reply).send)
    if (outcome.kind !== 'live') throw new Error('expected live data')
    expect(outcome.result.fetchedAt.toISOString()).toBe('2026-12-31T12:00:00.000Z')
    expect(outcome.result.rows.every((row) => row.stats)).toBe(true)
    const leader = liveLeader(outcome.result.rows)
    expect(leader?.post).toEqual(X)
    expect(interactions(leader!.stats!)).toBe(479101)
  })

  test('keeps the posts that worked when one is missing', async () => {
    const { send } = fakeFetch((url) => (url.includes('tiktok') ? reply(url) : new Response('{}', { status: 404 })))
    const outcome = await run([X, TIKTOK], send)
    if (outcome.kind !== 'live') throw new Error('expected live data')
    expect(outcome.result.rows.map((row) => row.failure)).toEqual(['missing', null])
    expect(liveLeader(outcome.result.rows)).toBeNull()
  })

  test('a blocked call falls back after one try, and the check after it has no key', async () => {
    const { calls, send } = fakeFetch((url) =>
      url.includes('/call/') ? new TypeError('Failed to fetch') : new Response(null),
    )
    expect(await run(ALL, send)).toEqual({ kind: 'fallback', failure: 'blocked' })
    expect(calls).toHaveLength(2)
    expect(calls[1].url).toBe('https://treg.to/favicon.svg')
    expect(headersOf(calls[1]).has('X-Treg-Token')).toBe(false)
  })

  test('no connection falls back as offline', async () => {
    const { send } = fakeFetch(() => new TypeError('Failed to fetch'))
    expect(await run([X], send)).toEqual({ kind: 'fallback', failure: 'offline' })
  })

  test.each([
    [401, 'key', 1],
    [402, 'credit', 2],
    [403, 'credit', 2],
    [429, 'limit', 1],
    [404, 'missing', 2],
    [500, 'other', 2],
    [202, 'other', 2],
  ] as const)('HTTP %i falls back as %s', async (status, failure, tries) => {
    const { calls, send } = fakeFetch(() => new Response('{"detail":"x"}', { status }))
    expect(await run([X, TIKTOK], send)).toEqual({ kind: 'fallback', failure })
    expect(calls).toHaveLength(tries)
  })

  test('an answer that is not JSON falls back', async () => {
    const { send } = fakeFetch(() => new Response('<html>'))
    expect(await run([X], send)).toEqual({ kind: 'fallback', failure: 'other' })
  })

  test('clearing the key mid-request stops it without a result', async () => {
    const controller = new AbortController()
    const { calls, send } = fakeFetch(() => {
      controller.abort()
      return new DOMException('Aborted', 'AbortError')
    })
    expect(fetchLive(ALL, KEY, controller.signal, send)).rejects.toThrow()
    expect(calls).toHaveLength(1)
  })
})

import {
  fetchPostStats,
  LookupError,
  type Failure,
  type PostRef,
  type PostStats,
} from './treg.ts'

export interface LiveRow {
  post: PostRef
  stats: PostStats | null
  failure: Failure | null
}

export interface LiveResult {
  rows: LiveRow[]
  fetchedAt: Date
}

export type LiveOutcome =
  | { kind: 'live'; result: LiveResult }
  /** Nothing loaded, so the app keeps showing sample data. */
  | { kind: 'fallback'; failure: Failure }

/** These fail every post the same way, so there is no point in asking again. */
const STOPS_ALL: Failure[] = ['blocked', 'offline', 'key', 'limit']

export async function fetchLive(
  posts: PostRef[],
  key: string,
  signal: AbortSignal,
  send: typeof fetch = fetch,
  now: () => Date = () => new Date(),
): Promise<LiveOutcome> {
  const rows: LiveRow[] = []
  let stopped: Failure | null = null
  for (const post of posts) {
    if (stopped) {
      rows.push({ post, stats: null, failure: stopped })
      continue
    }
    try {
      rows.push({ post, stats: await fetchPostStats(post, key, signal, send), failure: null })
    } catch (error) {
      if (!(error instanceof LookupError)) throw error
      if (STOPS_ALL.includes(error.failure)) stopped = error.failure
      rows.push({ post, stats: null, failure: error.failure })
    }
  }
  if (rows.some((row) => row.stats)) return { kind: 'live', result: { rows, fetchedAt: now() } }
  return { kind: 'fallback', failure: stopped ?? rows[0]?.failure ?? 'other' }
}

export function interactions({ likes, comments, shares }: PostStats): number {
  return (likes ?? 0) + (comments ?? 0) + (shares ?? 0)
}

/** The row with the most interactions, or null when there is no contest or a tie for first. */
export function liveLeader(rows: LiveRow[]): LiveRow | null {
  const ranked = rows
    .filter((row) => row.stats !== null)
    .sort((a, b) => interactions(b.stats!) - interactions(a.stats!))
  if (ranked.length < 2) return null
  return interactions(ranked[0].stats!) > interactions(ranked[1].stats!) ? ranked[0] : null
}

export const FAILURE_TEXT: Record<Failure, string> = {
  blocked: 'TREG refused the call because it came from a web page.',
  offline: 'TREG could not be reached. Check your connection and try again.',
  key: 'TREG did not accept this key.',
  credit: 'TREG declined the call. The account may be out of credit, or the key may not cover this lookup.',
  limit: 'This TREG account has hit a rate or spending limit. Try again later.',
  missing: 'TREG returned no numbers for this post.',
  other: 'TREG did not return a usable answer. Try again later.',
}

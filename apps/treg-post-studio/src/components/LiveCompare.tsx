import { getNetwork } from '../lib/networks.ts'
import { FAILURE_TEXT, interactions, liveLeader, type LiveResult } from '../lib/live.ts'
import { LiveLabel } from './Labels.tsx'

const show = (value: number | null) => (value === null ? '–' : value.toLocaleString('en-US'))

export function LiveCompare({ result }: { result: LiveResult }) {
  const { rows, fetchedAt } = result
  const leader = liveLeader(rows)
  return (
    <div className="panel live">
      <div className="table-head">
        <div>
          <h3>Your posts</h3>
          <p className="hint">
            Fetched <time dateTime={fetchedAt.toISOString()}>{fetchedAt.toLocaleString()}</time>
          </p>
        </div>
        <LiveLabel />
      </div>
      {leader && (
        <p className="live-leader">
          The {getNetwork(leader.post.network).name.replace(' caption', '')} post leads with{' '}
          {show(interactions(leader.stats!))} likes, comments, and shares combined.
        </p>
      )}
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th scope="col">Post</th>
              <th scope="col">Views</th>
              <th scope="col">Likes</th>
              <th scope="col">Comments</th>
              <th scope="col">Shares</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ post, stats, failure }) => (
              <tr key={post.url} data-leader={post === leader?.post}>
                <th scope="row">
                  {getNetwork(post.network).name.replace(' caption', '')}
                  <a href={post.url} rel="noreferrer">
                    {post.url.replace(/^https:\/\/(?:www\.)?/, '')}
                  </a>
                </th>
                {stats ? (
                  <>
                    <td>{show(stats.views)}</td>
                    <td>{show(stats.likes)}</td>
                    <td>{show(stats.comments)}</td>
                    <td>{show(stats.shares)}</td>
                  </>
                ) : (
                  <td colSpan={4} className="live-failure">
                    {FAILURE_TEXT[failure ?? 'other']}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="hint">
        Public counts right now, not a 7-day history. A dash means TREG’s source does not report that
        number. Reddit upvotes are listed as likes.
      </p>
    </div>
  )
}

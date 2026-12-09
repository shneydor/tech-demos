import { useMemo, useState } from 'react'
import { formatCount, formatWhen, mentionCount, postsFromOutput } from './lib/present.ts'
import {
  findMentionPair,
  findRadar,
  hasRecordings,
  mentionPairs,
  radarColumns,
  radarCreators,
  radarTopics,
  replayBanner,
  transcriptHook,
  type PlatformColumn,
  type RadarRecording,
} from './lib/replay.ts'

type View = 'radar' | 'mentions'

const PLATFORM_LABEL: Record<PlatformColumn['platform'], string> = {
  reddit: 'Reddit',
  tiktok: 'TikTok',
  youtube: 'YouTube',
}

const PLATFORM_COLOR: Record<PlatformColumn['platform'], string> = {
  reddit: 'var(--reddit)',
  tiktok: 'var(--tiktok)',
  youtube: 'var(--youtube)',
}

export default function App() {
  const topics = radarTopics()
  const pairs = mentionPairs()
  const [view, setView] = useState<View>('radar')
  const [topic, setTopic] = useState(topics[0]?.topic ?? '')
  const [activeTopic, setActiveTopic] = useState<string | null>(null)
  const [leftName, setLeftName] = useState(pairs[0]?.left.name ?? '')
  const [rightName, setRightName] = useState(pairs[0]?.right.name ?? '')
  const [mentionsOn, setMentionsOn] = useState(false)

  function loadPair(left: string, right: string) {
    setLeftName(left)
    setRightName(right)
    setMentionsOn(true)
    setView('mentions')
  }

  const radar = useMemo(() => (activeTopic ? findRadar(activeTopic) : null), [activeTopic])

  function loadTopic(next: string) {
    setTopic(next)
    setActiveTopic(next)
    setView('radar')
  }

  return (
    <main className="page">
      <p className="kicker">Free Social API · recorded replay</p>
      <h1>Social radar</h1>
      <p className="lede">
        Type a topic and read Reddit, TikTok, and YouTube side by side: posts ranked by the
        metric that endpoint returned, the opening line of the caption, and creator cards
        from the free profile calls. Every figure on a card comes from a response this demo
        recorded. A query that was not recorded stays empty.
      </p>

      <dl className="claims">
        <div className="claim">
          <dt>Free, inside a cap</dt>
          <dd>
            The social reads are $0 per call, then stop. Monid&apos;s catalog says 50 an hour and
            200 a day, shared by Reddit, TikTok, YouTube, Instagram, X, and LinkedIn, plus 300 a
            day across every Simple Free Tools endpoint. The landing page says the counter resets
            at 00:00 UTC.
          </dd>
        </div>
        <div className="claim">
          <dt>A key, and not from this page</dt>
          <dd>
            <code>POST /v1/run</code> requires a Monid API key. On 9 Dec 2026 that route sent no
            Access-Control-Allow-Origin to a browser, including github.io. This static page cannot
            call it, so there is no key field.
          </dd>
        </div>
        <div className="claim">
          <dt>Open source is the connector</dt>
          <dd>
            <a href="https://github.com/monid-ai/monid">monid-ai/monid</a> is MIT, and the README
            calls it the connector layer. The <code>sft</code> free endpoints are not in that
            repo. The social data is Monid&apos;s hosted service.
          </dd>
        </div>
        <div className="claim">
          <dt>No Jev score here</dt>
          <dd>
            The launch post&apos;s creator score is a paid TypeSafe Jev call. These free profile
            endpoints return karma, followers, or subscribers. The cards show those fields and
            nothing invented.
          </dd>
        </div>
      </dl>

      <section className="deck" aria-label="Query">
        <div className="tabs" role="tablist">
          <button type="button" className="tab" role="tab" aria-selected={view === 'radar'} onClick={() => setView('radar')}>
            Radar
          </button>
          <button type="button" className="tab" role="tab" aria-selected={view === 'mentions'} onClick={() => setView('mentions')}>
            Mentions
          </button>
        </div>

        {view === 'radar' ? (
          <form
            onSubmit={(event) => {
              event.preventDefault()
              setActiveTopic(topic)
            }}
          >
            <div className="row">
              <input
                aria-label="Topic, brand, or handle"
                value={topic}
                placeholder="Topic, brand, or handle"
                onChange={(event) => setTopic(event.target.value)}
              />
              <button className="go" type="submit">Show recording</button>
            </div>
            {topics.length > 0 ? (
              <div className="chips">
                {topics.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className="chip"
                    aria-pressed={activeTopic !== null && findRadar(activeTopic)?.id === item.id}
                    onClick={() => loadTopic(item.topic)}
                  >
                    {item.topic}
                  </button>
                ))}
              </div>
            ) : null}
          </form>
        ) : (
          <form
            onSubmit={(event) => {
              event.preventDefault()
              setMentionsOn(true)
            }}
          >
            <div className="row">
              <input aria-label="Your name" value={leftName} onChange={(event) => setLeftName(event.target.value)} placeholder="You" />
              <input aria-label="Competitor" value={rightName} onChange={(event) => setRightName(event.target.value)} placeholder="Competitor" />
              <button className="go" type="submit">Compare</button>
            </div>
            <p className="hint">
              There is no mentions endpoint. Each name is a keyword search. Reddit only returns a
              post when it contains every word. The count is how many posts were in that recorded
              page, not every mention on the platform.
            </p>
            {pairs.length > 0 ? (
              <div className="chips">
                {pairs.map((pair) => {
                  const active = findMentionPair(leftName, rightName)?.pair.id === pair.id && mentionsOn
                  return (
                    <button
                      key={pair.id}
                      type="button"
                      className="chip"
                      aria-pressed={active}
                      onClick={() => loadPair(pair.left.name, pair.right.name)}
                    >
                      {pair.left.name} vs {pair.right.name}
                    </button>
                  )
                })}
              </div>
            ) : null}
          </form>
        )}
      </section>

      {view === 'radar' ? (
        <RadarResults recording={radar} submitted={activeTopic !== null} query={activeTopic ?? ''} />
      ) : (
        <MentionsResults
          submitted={mentionsOn}
          left={leftName}
          right={rightName}
        />
      )}

      <footer className="colophon">
        <p>
          Source post: <a href="https://x.com/shengkunye/status/2130008191815864408">Introducing Free Social API</a>.
          Landing page: <a href="https://monid.ai/lp/free-social-api">monid.ai/lp/free-social-api</a> (<a href="https://freeapi.so">freeapi.so</a> redirects there).
          Catalog: <a href="https://monid.ai/tools/sft">Simple Free Tools</a>.
          {hasRecordings() ? '' : ' Recordings are not in this build yet.'}
        </p>
      </footer>
    </main>
  )
}

function RadarResults({ recording, submitted, query }: { recording: RadarRecording | null; submitted: boolean; query: string }) {
  if (!submitted) {
    return <p className="empty">Pick a recorded topic. The columns stay empty until a recording matches.</p>
  }
  if (!recording) {
    const known = radarTopics().map((item) => item.topic)
    return (
      <p className="empty">
        No recording for “{query}”. This page only replays queries that were captured from the API.
        {known.length > 0 ? ` Recorded topics: ${known.join(', ')}.` : ' No recordings were bundled.'}
      </p>
    )
  }
  const columns = radarColumns(recording)
  const creators = radarCreators(recording)
  const hook = transcriptHook(recording)
  const calls = [recording.reddit, recording.tiktok, recording.youtube, ...recording.creators]
  if (recording.transcript) calls.push(recording.transcript)
  return (
    <section aria-label="Recorded results">
      <p className="banner">{replayBanner()}</p>
      {recording.note ? <p className="column-note">{recording.note}</p> : null}
      <ul className="call-list">
        {calls.map((run) => (
          <li key={`${run.endpoint}-${JSON.stringify(run.requestInput)}`}>
            <code>{run.endpoint}</code>
            {' '}
            {Object.entries(run.requestInput).map(([key, value]) => `${key}=${String(value)}`).join(' ')}
          </li>
        ))}
      </ul>
      <div className="columns">
        {columns.map((column) => (
          <article className="column" key={column.platform} style={{ ['--rail' as string]: PLATFORM_COLOR[column.platform] }}>
            <header>
              <h2>{PLATFORM_LABEL[column.platform]}</h2>
              <span className="endpoint">{column.endpoint}</span>
            </header>
            {column.errorMessage ? (
              <p className="column-note">HTTP {column.httpStatus}. {column.errorMessage}</p>
            ) : column.posts.length === 0 ? (
              <p className="column-note">The call succeeded and returned no posts.</p>
            ) : (
              column.posts.map((post) => (
                <div className="post" key={`${post.url ?? post.title}`}>
                  {post.thumbnailUrl ? (
                    <img
                      className="thumb"
                      alt=""
                      src={post.thumbnailUrl}
                      referrerPolicy="no-referrer"
                      onError={(event) => {
                        event.currentTarget.style.display = 'none'
                      }}
                    />
                  ) : null}
                  <h3>
                    {post.url ? <a href={post.url}>{post.title}</a> : post.title}
                  </h3>
                  {post.hook && post.hook !== post.title ? <p className="hook">{post.hook}</p> : null}
                  <p className="meta">
                    <span>{post.author ?? 'Unknown author'}</span>
                    <span className="metric">
                      {post.metricLabel} {post.metric === null ? '—' : formatCount(post.metric)}
                    </span>
                    {post.extra ? <span>{post.extra}</span> : null}
                    {formatWhen(post.postedAt) ? <span>{formatWhen(post.postedAt)}</span> : null}
                  </p>
                </div>
              ))
            )}
          </article>
        ))}
      </div>
      {hook ? (
        <p className="banner">Opening line from {hook.endpoint}: “{hook.text}”</p>
      ) : null}
      {creators.length > 0 ? (
        <div className="creators">
          {creators.map((creator) => (
            <article className="creator-card" key={`${creator.platform}-${creator.handle}`}>
              <p className="endpoint">{creator.platform}</p>
              <h3>{creator.url ? <a href={creator.url}>{creator.handle}</a> : creator.handle}</h3>
              {creator.displayName && creator.displayName !== creator.handle ? <p className="meta">{creator.displayName}</p> : null}
              {creator.bio ? <p className="bio">{creator.bio}</p> : null}
              <ul className="stats">
                {creator.stats.map((stat) => (
                  <li key={stat.label}><strong>{stat.value}</strong>{stat.label}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      ) : null}
    </section>
  )
}

function MentionsResults({ submitted, left, right }: { submitted: boolean; left: string; right: string }) {
  const pairs = mentionPairs()
  if (!submitted) {
    return <p className="empty">Enter two names, or pick a recorded pair. Results appear only when both names match a recording.</p>
  }
  if (pairs.length === 0) {
    return <p className="empty">No mentions recording was bundled.</p>
  }
  const match = findMentionPair(left, right)
  if (!match) {
    const known = pairs.map((pair) => `${pair.left.name} vs ${pair.right.name}`)
    return (
      <p className="empty">
        No recording for “{left}” vs “{right}”. Recorded pairs: {known.join('; ')}.
      </p>
    )
  }
  const { pair, swapped } = match
  const you = swapped ? pair.right : pair.left
  const them = swapped ? pair.left : pair.right
  return (
    <section aria-label="Mention comparison">
      <p className="banner">{replayBanner()}</p>
      {pair.note ? <p className="column-note">{pair.note}</p> : null}
      <div className="pair">
        {[you, them].map((side) => (
          <article className="side" key={side.name}>
            <h2>{side.name}</h2>
            <dl className="count-row">
              {(['reddit', 'tiktok', 'youtube'] as const).map((platform) => {
                const run = side[platform]
                const count = mentionCount(run.output, run.httpStatus)
                const top = postsFromOutput(platform, run.output)[0]
                return (
                  <div key={platform}>
                    <dt>{PLATFORM_LABEL[platform]}</dt>
                    <dd>{count === null ? '—' : count}</dd>
                    {top ? <p className="hint">{top.title}</p> : null}
                    {run.httpStatus === 404 ? <p className="hint">HTTP 404. No match in this window.</p> : null}
                  </div>
                )
              })}
            </dl>
            <p className="hint">
              Hits in the recorded page (each search asked for at most 5). A 404 from this API is zero matches.
              The line under a count is the top post in that page, ranked by the metric that endpoint returned.
            </p>
          </article>
        ))}
      </div>
    </section>
  )
}

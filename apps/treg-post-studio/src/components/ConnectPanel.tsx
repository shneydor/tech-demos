import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { FAILURE_TEXT, fetchLive, type LiveResult } from '../lib/live.ts'
import { MAX_POSTS, parsePostList } from '../lib/treg.ts'
import { clearKey, isUsableKey, readKey, saveKey } from '../lib/tregKey.ts'

interface Props {
  onResult: (result: LiveResult | null) => void
}

export function ConnectPanel({ onResult }: Props) {
  const id = useId()
  const [hasKey, setHasKey] = useState(() => readKey() !== null)
  const [open, setOpen] = useState(hasKey)
  const [entry, setEntry] = useState('')
  const [urls, setUrls] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [fellBack, setFellBack] = useState(false)
  const request = useRef<AbortController | null>(null)

  const message = useRef<HTMLDivElement>(null)

  useEffect(() => () => request.current?.abort(), [])
  useEffect(() => {
    if (error) message.current?.scrollIntoView({ block: 'nearest' })
  }, [error])

  const fail = (message: string, didFallBack = false) => {
    setError(message)
    setFellBack(didFallBack)
  }

  const saveEntry = (event: FormEvent) => {
    event.preventDefault()
    const key = entry.trim()
    if (!isUsableKey(key)) return fail('That does not look like a TREG key. Check for missing or extra characters.')
    if (!saveKey(key)) return fail('This browser blocks session storage, so the key cannot be kept.')
    setEntry('')
    setHasKey(true)
    setError(null)
  }

  const removeKey = () => {
    request.current?.abort()
    clearKey()
    setHasKey(false)
    setEntry('')
    setError(null)
    onResult(null)
  }

  const lookUp = async (event: FormEvent) => {
    event.preventDefault()
    const key = readKey()
    if (!key) {
      setHasKey(false)
      return fail('The key is no longer in this tab. Paste it again.')
    }
    const { posts, invalid } = parsePostList(urls)
    if (invalid.length > 0) return fail(`Not a post link this demo can read: ${invalid[0]}`)
    if (posts.length === 0) return fail('Paste at least one post link.')
    if (posts.length > MAX_POSTS) return fail(`Use up to ${MAX_POSTS} links at a time.`)

    const controller = new AbortController()
    request.current = controller
    setBusy(true)
    setError(null)
    try {
      const outcome = await fetchLive(posts, key, controller.signal)
      if (outcome.kind === 'live') {
        onResult(outcome.result)
      } else {
        onResult(null)
        fail(FAILURE_TEXT[outcome.failure], true)
      }
    } catch {
      if (!controller.signal.aborted) fail(FAILURE_TEXT.other, true)
    } finally {
      if (request.current === controller) {
        request.current = null
        setBusy(false)
      }
    }
  }

  return (
    <section id="connect" aria-labelledby="connect-title">
      <header className="section-head">
        <div>
          <h2 id="connect-title">Connect TREG</h2>
          <p>Optional. The rest of the demo works without it.</p>
        </div>
      </header>
      <div className="panel connect">
        <div className="connect-note">
          <h3>Live numbers can’t load here yet</h3>
          <p>
            TREG can look up real post stats, but it doesn’t accept calls from web pages like this
            one. Its docs say to{' '}
            <a href="https://docs.treg.to/http-api">keep the key on a server</a>, because anyone who
            can read it can spend your balance. This demo has no server, so it stays on sample data.
          </p>
          <p className="hint">Checked 31 December 2026.</p>
        </div>

        <details open={open} onToggle={(event) => setOpen(event.currentTarget.open)}>
          <summary>Try it with your own key</summary>
          <div className="connect-body">
            <p className="hint">
              This works only if TREG has started allowing web pages. Your key stays in this tab until
              you clear it or close the tab, and is sent only to treg.to.
            </p>

            {hasKey ? (
              <div className="key-row">
                <span>Key saved for this tab</span>
                <button type="button" className="button" onClick={removeKey}>
                  Clear key
                </button>
              </div>
            ) : (
              <form className="key-row" onSubmit={saveEntry}>
                <label htmlFor={`${id}-key`}>TREG API key</label>
                <input
                  id={`${id}-key`}
                  type="password"
                  autoComplete="off"
                  spellCheck={false}
                  value={entry}
                  onChange={(event) => setEntry(event.target.value)}
                />
                <button type="submit" className="button" disabled={entry.trim() === ''}>
                  Use key
                </button>
              </form>
            )}

            {hasKey && (
              <form className="lookup" onSubmit={lookUp}>
                <label htmlFor={`${id}-urls`}>Post links, one per line, up to {MAX_POSTS}</label>
                <textarea
                  id={`${id}-urls`}
                  rows={4}
                  spellCheck={false}
                  value={urls}
                  aria-describedby={`${id}-cost`}
                  onChange={(event) => setUrls(event.target.value)}
                />
                <p className="hint" id={`${id}-cost`}>
                  LinkedIn, X, Reddit, or TikTok. TREG lists these lookups at $0.004 or less each, paid
                  from your TREG credit. They are not on its free list.
                </p>
                <button type="submit" className="button primary" disabled={busy}>
                  {busy ? 'Asking TREG…' : 'Get live numbers'}
                </button>
              </form>
            )}

            <div role="status" ref={message}>
              {error && (
                <p className="connect-error">
                  {error}
                  {fellBack && ' Nothing was loaded, and the demo is still using sample data.'}
                </p>
              )}
            </div>
          </div>
        </details>
      </div>
    </section>
  )
}

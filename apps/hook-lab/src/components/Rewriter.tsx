import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { STYLES } from '../lib/catalog.ts'
import { diffWords, type DiffRun } from '../lib/diff.ts'
import { AUDIENCES, AUDIENCE_PROFILES, rewrite, type Audience, type Hook } from '../lib/rewrite.ts'
import { whyItWorks } from '../lib/styleNotes.ts'
import type { Values } from '../lib/template.ts'
import { CopyButton, FitBadge, FlagList, Switch, VoiceBadge } from './shared.tsx'

const SAMPLES = [
  { draft: 'We tried AI agents in code review and learned a lot', detail: '' },
  { draft: 'AI code review is only as good as the team that owns it', detail: '' },
  {
    draft: 'We moved our nightly builds to GitHub Actions',
    detail: 'cut build time from 40 minutes to 9 minutes',
  },
]

type Props = {
  incoming?: { draft: string; id: number }
  onOpen: (n: number, values: Values) => void
}

export function Rewriter({ incoming, onOpen }: Props) {
  const [draft, setDraft] = useState('')
  const [detail, setDetail] = useState('')
  const [submitted, setSubmitted] = useState<{ draft: string; detail: string }>()
  const [audience, setAudience] = useState<Audience>('VP R&D')
  const [picked, setPicked] = useState<number[]>([])
  const [guardOn, setGuardOn] = useState(true)
  const results = useRef<HTMLDivElement>(null)

  const run = (next: { draft: string; detail: string }) => {
    setDraft(next.draft)
    setDetail(next.detail)
    setSubmitted(next)
    // On a phone the results sit below the form, out of sight.
    if (window.matchMedia('(max-width: 899px)').matches) {
      requestAnimationFrame(() => results.current?.scrollIntoView({ block: 'start' }))
    }
  }

  useLayoutEffect(() => {
    if (incoming) run({ draft: incoming.draft, detail: '' })
  }, [incoming])

  const chips = STYLES.filter((style) => !guardOn || style.fit !== 'low')
  const styles = picked.filter((n) => chips.some((style) => style.style === n))
  const styleKey = styles.join()

  const result = useMemo(
    () => submitted && rewrite({ ...submitted, audience, guardOn, styles: styleKey ? styleKey.split(',').map(Number) : [] }),
    [submitted, audience, guardOn, styleKey],
  )

  const stale = submitted && (submitted.draft !== draft || submitted.detail !== detail)
  const canRun = draft.trim() !== ''
  const saysWe = /^(?:we|our)\b/i.test(submitted?.draft.trim() ?? '')

  return (
    <div className="split">
      <form
        className="controls"
        onSubmit={(event) => {
          event.preventDefault()
          if (canRun) run({ draft, detail })
        }}
      >
        <label className="field">
          <span>Paste your draft opener or topic</span>
          <textarea
            rows={3}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && canRun) run({ draft, detail })
            }}
          />
        </label>
        <label className="field">
          <span>
            Real detail or outcome <small>optional</small>
          </span>
          <input
            type="text"
            value={detail}
            placeholder="cut review time from 3 days to 4 hours"
            onChange={(e) => setDetail(e.target.value)}
          />
        </label>
        <button type="submit" className="button primary wide" disabled={!canRun}>
          Rewrite
        </button>

        <fieldset>
          <legend>Audience</legend>
          <div className="segments">
            {AUDIENCES.map((name) => (
              <label key={name}>
                <input
                  type="radio"
                  name="audience"
                  checked={audience === name}
                  onChange={() => setAudience(name)}
                />
                <span>{name}</span>
              </label>
            ))}
          </div>
          <p className="hint">{AUDIENCE_PROFILES[audience].blurb}</p>
        </fieldset>

        <div>
          <Switch checked={guardOn} onChange={setGuardOn}>
            Executive voice guard
          </Switch>
          <p className="hint">
            {guardOn
              ? 'High-fit styles come first. Engagement-bait styles are hidden.'
              : 'All styles compete, and at least one low-fit hook is shown unless you filter by style.'}
          </p>
        </div>

        <fieldset>
          <legend>
            Styles
            {styles.length > 0 && (
              <button type="button" className="link" onClick={() => setPicked([])}>
                Clear {styles.length}
              </button>
            )}
          </legend>
          <div className="chips">
            {chips.map(({ style, name }) => (
              <button
                key={style}
                type="button"
                className="chip"
                aria-pressed={styles.includes(style)}
                onClick={() =>
                  setPicked((now) => (now.includes(style) ? now.filter((n) => n !== style) : [...now, style]))
                }
              >
                {name}
              </button>
            ))}
          </div>
        </fieldset>
      </form>

      <div className="results" ref={results}>
        {!result || !submitted ? (
          <div className="empty">
            <h2>Turn a flat first line into up to five better openers.</h2>
            <p>
              Your words go into William Salim’s templates. Anything you did not say stays in{' '}
              <span className="slot">[brackets]</span> for you to fill.
            </p>
            <h3>Try one of these</h3>
            <ul className="samples">
              {SAMPLES.map((sample) => (
                <li key={sample.draft}>
                  <button type="button" onClick={() => run(sample)}>
                    “{sample.draft}”{sample.detail && <small>with the detail “{sample.detail}”</small>}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <>
            <div className="results-head">
              <h2>{result.hooks.length} rewrites</h2>
              <p className="legend">
                <span className="run-kept">your words</span>
                <span className="run-changed">template</span>
                <span className="slot">[still to fill]</span>
              </p>
            </div>
            {stale && <p className="notice">You changed the draft. Press Rewrite to update these.</p>}
            {Object.keys(result.facts).length === 0 && (
              <p className="notice">
                No clear topic found in that draft, so the blanks are left open. Name the thing you did or
                the subject, such as “We tried AI agents in code review”.
              </p>
            )}
            {saysWe && (
              <p className="notice">Your draft says “we” but most templates say “I”. Fix that before you post.</p>
            )}
            <ol className="hooks">
              {result.hooks.map((hook) => (
                <HookCard key={hook.entry.template.n} hook={hook} original={submitted} onOpen={onOpen} />
              ))}
            </ol>
          </>
        )}
      </div>
    </div>
  )
}

function Runs({ runs }: { runs: DiffRun[] }) {
  return runs.map((run, i) => (
    <span key={i}>
      {i > 0 && ' '}
      <span className={run.state === 'blank' ? 'slot' : `run-${run.state}`}>{run.text}</span>
    </span>
  ))
}

type CardProps = {
  hook: Hook
  original: { draft: string; detail: string }
  onOpen: Props['onOpen']
}

function HookCard({ hook, original, onOpen }: CardProps) {
  const { template, style } = hook.entry
  const before = original.detail.trim() ? `${original.draft.trim()} ${original.detail.trim()}` : original.draft.trim()
  const diff = useMemo(() => diffWords(before, hook.text), [before, hook.text])

  return (
    <li className="hook">
      <dl className="diff">
        <div className="before">
          <dt>Before</dt>
          <dd>
            <Runs runs={diff.before} />
          </dd>
        </div>
        <div className="after">
          <dt>After</dt>
          <dd>
            <Runs runs={diff.after} />
          </dd>
        </div>
      </dl>
      <p className="source">
        <strong>#{template.n}</strong> {style.name} <FitBadge fit={style.fit} /> <VoiceBadge flags={hook.flags} />
      </p>
      <FlagList flags={hook.flags} />
      <p className="why">
        <strong>Why it works:</strong> {whyItWorks(style)}
      </p>
      <p className="check">
        <strong>Fit note:</strong> {style.fit_note}
      </p>
      <div className="actions">
        <CopyButton text={hook.text} />
        <button type="button" className="button quiet" onClick={() => onOpen(template.n, hook.values)}>
          {hook.blanks > 0 ? `Fill ${hook.blanks} ${hook.blanks === 1 ? 'blank' : 'blanks'}` : 'Edit in Playground'}
        </button>
      </div>
    </li>
  )
}

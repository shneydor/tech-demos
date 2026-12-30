import { Check } from 'lucide-react'
import { useState } from 'react'
import { getNetwork, type NetworkId } from '../lib/networks.ts'
import { buildCall, type CallId } from '../lib/publish.ts'
import type { Variation, VariationId } from '../lib/variations.ts'
import { SampleLabel } from './Labels.tsx'

export const STEPS = [
  'Build one request per variation',
  'Agent calls the publish tool',
  'Tool confirms, with nothing posted',
  'Agent reads back 7 days of results',
]

interface Props {
  network: NetworkId
  variations: Variation[]
  /** Steps finished so far, or null before the first run. */
  progress: number | null
  stale: boolean
  canPublish: boolean
  hasVariations: boolean
  onPublish: () => void
}

function Json({ value }: { value: object }) {
  const parts = JSON.stringify(value, null, 2).split(/("(?:[^"\\]|\\.)*")(?=:)/)
  return (
    <pre tabIndex={0}>
      {parts.map((part, index) =>
        index % 2 === 1 ? (
          <span className="json-key" key={index}>
            {part}
          </span>
        ) : (
          part
        ),
      )}
    </pre>
  )
}

export function PublishPanel(props: Props) {
  const { network, variations, progress, stale, canPublish, hasVariations, onPublish } = props
  const [chosenCall, setCall] = useState<CallId>('publish')
  const [chosenId, setId] = useState<VariationId>('hook')

  const running = progress !== null && progress < STEPS.length
  const done = progress === STEPS.length
  const call = done ? chosenCall : 'publish'
  const variation = variations.find((item) => item.id === chosenId) ?? variations[0]
  const payload = variation ? buildCall(call, network, variation) : null
  const hasResponse = progress !== null && progress >= 3

  return (
    <section id="publish" aria-labelledby="publish-title">
      <header className="section-head">
        <div>
          <h2 id="publish-title">Publish (simulated)</h2>
          <p>
            {hasVariations
              ? 'Rehearse the two calls an agent would make: publish the post, then read back how it did.'
              : 'Once you have variations, you can rehearse publishing them here.'}
          </p>
        </div>
      </header>
      {hasVariations && (
        <div className="publish">
          <div className="panel publish-flow">
            <button
              type="button"
              className="button simulate"
              disabled={!canPublish || running}
              onClick={() => {
                setCall('publish')
                onPublish()
              }}
            >
              {running ? 'Simulating…' : 'Publish (simulated)'}
            </button>
            <p className="hint">
              {!canPublish
                ? 'Include at least one variation above.'
                : stale
                  ? 'This run used an earlier version. Publish again to use the current one.'
                  : `${variations.length} ${variations.length === 1 ? 'variation' : 'variations'} for ${getNetwork(network).name}. No account, no key, no request.`}
            </p>
            <ol className="steps" aria-live="polite">
              {STEPS.map((step, index) => {
                const state =
                  progress === null || index > progress ? 'waiting' : index < progress ? 'done' : 'active'
                return (
                  <li key={step} data-state={state}>
                    <span className="step-mark" aria-hidden="true">
                      {state === 'done' && <Check />}
                    </span>
                    {step}
                    <span className="sr-only">{state === 'done' ? ' (done)' : ''}</span>
                  </li>
                )
              })}
            </ol>
            {done && (
              <a className="button" href="#performance">
                Compare performance
              </a>
            )}
          </div>

          <div className="console">
            <p className="stamp">SIMULATED — NOTHING WAS POSTED</p>
            {payload && variation ? (
              <>
                <div className="console-controls">
                  <div className="segmented" role="group" aria-label="Agent call">
                    <button type="button" aria-pressed={call === 'publish'} onClick={() => setCall('publish')}>
                      Publish
                    </button>
                    <button
                      type="button"
                      aria-pressed={call === 'metrics'}
                      disabled={!done}
                      onClick={() => setCall('metrics')}
                    >
                      Read results
                    </button>
                  </div>
                  <div className="segmented" role="group" aria-label="Variation">
                    {variations.map((item) => (
                      <button
                        type="button"
                        key={item.id}
                        aria-pressed={item.id === variation.id}
                        aria-label={`${item.letter}, ${item.name}`}
                        onClick={() => setId(item.id)}
                      >
                        {item.letter}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="payloads">
                  <div>
                    <h3>Request</h3>
                    <Json value={payload.request} />
                  </div>
                  <div>
                    <h3>
                      Response {call === 'metrics' && <SampleLabel />}
                    </h3>
                    {hasResponse ? (
                      <Json value={payload.response} />
                    ) : (
                      <p className="console-empty">
                        {running ? 'Waiting for the simulated reply…' : 'Appears after you publish.'}
                      </p>
                    )}
                  </div>
                </div>
              </>
            ) : (
              <p className="console-empty">Include a variation to see its request.</p>
            )}
            <p className="console-note">
              The JSON shape is made up for illustration. It is not Treg’s documented API.
            </p>
          </div>
        </div>
      )}
    </section>
  )
}

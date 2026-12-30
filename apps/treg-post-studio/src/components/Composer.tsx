import { useId } from 'react'
import { getNetwork, measure, NETWORKS, type NetworkId } from '../lib/networks.ts'

interface Props {
  text: string
  network: NetworkId
  saved: boolean
  onText: (text: string) => void
  onNetwork: (network: NetworkId) => void
  onExample: () => void
  onGenerate: () => void
}

export function Composer({ text, network, saved, onText, onNetwork, onExample, onGenerate }: Props) {
  const id = useId()
  const isEmpty = text.trim() === ''
  const meters = measure(network, text)
  const over = meters.filter((meter) => meter.used > meter.limit)

  return (
    <section className="panel composer" aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`} className="sr-only">
        Draft
      </h2>
      <fieldset className="networks">
        <legend className="sr-only">Network</legend>
        {NETWORKS.map((item) => (
          <label key={item.id}>
            <input
              type="radio"
              name={`${id}-network`}
              value={item.id}
              checked={network === item.id}
              onChange={() => onNetwork(item.id)}
            />
            <span>{item.name}</span>
          </label>
        ))}
      </fieldset>

      <label className="sr-only" htmlFor={`${id}-draft`}>
        Draft post
      </label>
      <textarea
        id={`${id}-draft`}
        dir="auto"
        value={text}
        placeholder="Write your post here"
        aria-describedby={`${id}-hint ${id}-meters`}
        onChange={(event) => onText(event.target.value)}
      />

      <div className="meters" id={`${id}-meters`}>
        {meters.map((meter) => {
          const isOver = meter.used > meter.limit
          return (
            <div className="meter" key={meter.label} data-over={isOver}>
              <span className="meter-label">{meter.label}</span>
              <span className="meter-track" aria-hidden="true">
                <span style={{ inlineSize: `${Math.min(100, (meter.used / meter.limit) * 100)}%` }} />
              </span>
              <span className="meter-count">
                {meter.used.toLocaleString('en-US')} / {meter.limit.toLocaleString('en-US')}
              </span>
            </div>
          )
        })}
      </div>
      <p className="hint" id={`${id}-hint`} role="status">
        {over.length > 0
          ? `${over
              .map((meter) => `${meter.label} over by ${(meter.used - meter.limit).toLocaleString('en-US')}`)
              .join('. ')}. The variations will be trimmed to fit.`
          : getNetwork(network).hint}
      </p>

      <div className="composer-actions">
        <button type="button" className="button primary" disabled={isEmpty} onClick={onGenerate}>
          Generate 4 variations
        </button>
        {isEmpty ? (
          <button type="button" className="button" onClick={onExample}>
            Use a fictional example
          </button>
        ) : (
          <button type="button" className="button" onClick={() => onText('')}>
            Clear
          </button>
        )}
        <span className="saved">
          {isEmpty
            ? ''
            : saved
              ? 'Saved in this browser'
              : 'Not saved. This browser blocks local storage.'}
        </span>
      </div>
    </section>
  )
}

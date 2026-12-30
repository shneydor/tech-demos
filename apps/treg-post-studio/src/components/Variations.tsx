import { getNetwork, measure, type NetworkId } from '../lib/networks.ts'
import type { Variation, VariationId } from '../lib/variations.ts'
import { NetworkCard } from './NetworkCard.tsx'
import { VariationTag } from './Labels.tsx'

interface Props {
  network: NetworkId
  variations: Variation[]
  selected: Set<VariationId>
  feedView: boolean
  winner: VariationId | null
  onToggle: (id: VariationId) => void
  onFeedView: (value: boolean) => void
}

export function Variations(props: Props) {
  const { network, variations, selected, feedView, winner, onToggle, onFeedView } = props
  return (
    <section id="variations" aria-labelledby="variations-title">
      <header className="section-head">
        <div>
          <h2 id="variations-title">Variations</h2>
          <p>
            {variations.length > 0
              ? `Four fixed rules, no AI. Previews imitate posts on ${getNetwork(network).name.replace(' caption', '')}.`
              : 'Generate from a draft to see four rewrites side by side.'}
          </p>
        </div>
        {variations.length > 0 && (
          <label className="switch">
            <input
              type="checkbox"
              role="switch"
              checked={feedView}
              onChange={(event) => onFeedView(event.target.checked)}
            />
            Show only the first lines
          </label>
        )}
      </header>
      {variations.length > 0 && (
        <ul className="variations">
          {variations.map((variation) => (
            <li key={variation.id} data-v={variation.id} data-off={!selected.has(variation.id)}>
              <div className="variation-head">
                <VariationTag id={variation.id} letter={variation.letter} />
                <h3>{variation.name}</h3>
                {winner === variation.id && <span className="winner-label">Winner</span>}
              </div>
              <p className="variation-note">
                {variation.note}
                {variation.trimmed && ' Trimmed to fit.'}
              </p>
              <NetworkCard network={network} text={variation.text} feedView={feedView} />
              <div className="variation-foot">
                <label>
                  <input
                    type="checkbox"
                    checked={selected.has(variation.id)}
                    onChange={() => onToggle(variation.id)}
                  />
                  Include {variation.letter}
                </label>
                <span>
                  {measure(network, variation.text)
                    .map((meter) => `${meter.label === 'Characters' ? '' : `${meter.label} `}${meter.used}/${meter.limit.toLocaleString('en-US')}`)
                    .join(', ')}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

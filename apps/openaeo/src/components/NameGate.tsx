import { useState } from 'react'
import type { Product } from '../lib/audit.ts'
import { gateBrandMention } from '../lib/score.ts'

const PRESETS: Record<string, string[]> = {
  quillkeep: [
    'Quillkeep invoices publishers at $29 a month.',
    'Quillkeep Stationery ships paper goods.',
    'See https://quillkeep.example/pricing for the plan.',
    'A roundup (quillkeep.example) lists it.',
  ],
  sable: [
    'Sable Relay calls the person on call.',
    'A sable coat in wool.',
    'https://sablerelay.example/pricing',
  ],
}

export function NameGate({ product }: { product: Product }) {
  const presets = PRESETS[product.id] ?? []
  const [text, setText] = useState(presets[0] ?? '')
  const result = gateBrandMention(text, product)

  return (
    <section className="gate">
      <h3>Name gate</h3>
      <p className="prose">
        The script matches {product.brand}
        {product.aliases.length ? ` and ${product.aliases.join(', ')}` : ''} after blanking URLs
        and parenthetical domains. A sentence that also names{' '}
        {product.notConfusedWith.map((entry) => entry.name).join(', ')} is skipped. This box does
        not change the audit.
      </p>
      <div className="chips">
        {presets.map((preset) => (
          <button
            key={preset}
            type="button"
            className={preset === text ? 'chip on' : 'chip'}
            onClick={() => setText(preset)}
          >
            {preset}
          </button>
        ))}
      </div>
      <label className="gate-label" htmlFor="gate-text">
        Sentence
      </label>
      <textarea
        id="gate-text"
        value={text}
        maxLength={280}
        rows={3}
        onChange={(event) => setText(event.target.value)}
      />
      <p className={result.counted ? 'gate-result yes' : 'gate-result no'}>
        {result.counted
          ? `${product.brand} is counted in this sentence.`
          : `${product.brand} is not counted in this sentence.`}
        {result.skippedSentences.length
          ? ` Skipped: “${result.skippedSentences[0]}”.`
          : ''}
      </p>
    </section>
  )
}

import { STYLES, entryFor } from '../lib/catalog.ts'
import { countBlanks, fillTemplate, parseTemplate } from '../lib/template.ts'
import { checkVoice } from '../lib/voiceGuard.ts'
import { whyItWorks } from '../lib/styleNotes.ts'
import { CopyButton, FitBadge, FlagList, TemplateText, VoiceBadge } from './shared.tsx'

export type PlaygroundState = { n: number; values: (string | undefined)[] }

type Props = {
  state: PlaygroundState
  onChange: (next: PlaygroundState) => void
  onSend: (text: string) => void
}

export function Playground({ state, onChange, onSend }: Props) {
  const { template, style } = entryFor(state.n)
  const parts = parseTemplate(template.text)
  const slots = parts.filter((part) => part.kind === 'slot')
  const preview = fillTemplate(template.text, state.values)
  const blanks = slots.filter((slot) => !state.values[slot.index]?.trim()).length
  const flags = checkVoice(preview, style.fit)

  const setValue = (index: number, value: string) => {
    const values = slots.map((slot) => state.values[slot.index])
    values[index] = value
    onChange({ n: state.n, values })
  }

  return (
    <div className="split">
      <div className="controls">
        <label className="field">
          <span>Style</span>
          <select
            value={style.style}
            onChange={(e) => {
              const next = STYLES.find((s) => s.style === Number(e.target.value))
              if (next) onChange({ n: next.templates[0].n, values: [] })
            }}
          >
            {STYLES.map(({ style: id, name, fit }) => (
              <option key={id} value={id}>
                {name} ({fit} fit)
              </option>
            ))}
          </select>
        </label>
        <fieldset>
          <legend>Template</legend>
          <div className="picker">
            {style.templates.map(({ n, text }) => (
              <label key={n}>
                <input
                  type="radio"
                  name="template"
                  checked={n === template.n}
                  onChange={() => onChange({ n, values: [] })}
                />
                <span className="picker-row">
                  <span className="number">#{n}</span>
                  <span>
                    <TemplateText text={text} />
                  </span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      </div>

      <div className="results">
        <div className="fill">
          <div className="fill-head">
            <h2>Fill in the blanks</h2>
            {blanks < slots.length && (
              <button type="button" className="link" onClick={() => onChange({ n: state.n, values: [] })}>
                Clear
              </button>
            )}
          </div>
          <p className="fill-line">
            {parts.map((part, i) => {
              if (part.kind === 'text') return <span key={i}>{part.value}</span>
              const value = state.values[part.index] ?? ''
              const placeholder = `[${part.label}]`
              return (
                <span key={`${template.n}-${i}`} className="grow" data-value={value || placeholder}>
                  <input
                    type="text"
                    size={1}
                    value={value}
                    placeholder={placeholder}
                    aria-label={part.label}
                    onChange={(e) => setValue(part.index, e.target.value)}
                  />
                </span>
              )
            })}
          </p>
        </div>

        <div className="preview">
          <h2>Live preview</h2>
          <p className="preview-text" data-testid="preview">
            <TemplateText text={preview} />
          </p>
          <p className="source">
            <strong>#{template.n}</strong> {style.name} <FitBadge fit={style.fit} /> <VoiceBadge flags={flags} />
          </p>
          <FlagList flags={flags} />
          <p className="why">
            <strong>Why it works:</strong> {whyItWorks(style)}
          </p>
          <p className="check">
            <strong>Fit note:</strong> {style.fit_note}
          </p>
          <div className="actions">
            <CopyButton text={preview} label="Copy filled hook" primary />
            <button type="button" className="button" onClick={() => onSend(preview)}>
              Send to Rewriter
            </button>
            {countBlanks(preview) > 0 && (
              <span className="hint">
                {blanks} {blanks === 1 ? 'blank' : 'blanks'} left
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

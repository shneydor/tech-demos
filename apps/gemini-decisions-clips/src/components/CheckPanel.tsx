import type { Check } from '../lib/questions.ts'

type CheckPanelProps = {
  checks: Check[]
  draft: string
  note: string | null
  running: boolean
  onToggle: (id: string) => void
  onRemove: (id: string) => void
  onDraft: (value: string) => void
  onAdd: () => void
  onScore: () => void
  onStop: () => void
}

export function CheckPanel({
  checks,
  draft,
  note,
  running,
  onToggle,
  onRemove,
  onDraft,
  onAdd,
  onScore,
  onStop,
}: CheckPanelProps) {
  const selected = checks.filter((check) => check.selected).length
  return (
    <section className="panel" aria-labelledby="checks-heading">
      <div className="panel-kicker">Yes / no · noul</div>
      <h2 id="checks-heading">Checks</h2>
      <p className="panel-copy">
        Each phrase becomes one question. The model sees the full sentence, and a successful
        response is a probability. Output tokens on that API are zero.
      </p>
      <div className="chips" role="group" aria-label="Yes/no checks">
        {checks.map((check) => (
          <span key={check.id} className={check.selected ? 'chip chip-on' : 'chip'}>
            <button
              type="button"
              className="chip-toggle"
              aria-pressed={check.selected}
              disabled={running}
              onClick={() => onToggle(check.id)}
            >
              {check.phrase}
            </button>
            {check.custom ? (
              <button
                type="button"
                className="chip-remove"
                aria-label={`Remove ${check.phrase}`}
                disabled={running}
                onClick={() => onRemove(check.id)}
              >
                ×
              </button>
            ) : null}
          </span>
        ))}
      </div>
      <form
        className="add-row"
        onSubmit={(event) => {
          event.preventDefault()
          onAdd()
        }}
      >
        <label className="sr-only" htmlFor="new-check">
          Write a yes/no check
        </label>
        <input
          id="new-check"
          className="text-input"
          value={draft}
          maxLength={120}
          disabled={running}
          placeholder="Write a check, such as a boat"
          onChange={(event) => onDraft(event.target.value)}
        />
        <button type="submit" className="button button-ghost" disabled={running || draft.trim().length < 2}>
          Add
        </button>
      </form>
      {note ? <p className="fine">{note}</p> : null}
      <div className="score-row">
        {running ? (
          <button type="button" className="button button-primary" onClick={onStop}>
            Stop
          </button>
        ) : (
          <button type="button" className="button button-primary" onClick={onScore}>
            Score library
          </button>
        )}
        <p className="fine">
          {selected === 0
            ? 'Tick or write a check, then score.'
            : `${selected} check${selected === 1 ? '' : 's'} selected. Each press sends all ten stills.`}
        </p>
      </div>
    </section>
  )
}

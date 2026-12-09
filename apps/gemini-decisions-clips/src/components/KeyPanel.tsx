type KeyPanelProps = {
  apiKey: string
  persist: boolean
  revealed: boolean
  onChange: (value: string) => void
  onPersist: (persist: boolean) => void
  onClear: () => void
  onToggleReveal: () => void
}

export function KeyPanel({
  apiKey,
  persist,
  revealed,
  onChange,
  onPersist,
  onClear,
  onToggleReveal,
}: KeyPanelProps) {
  return (
    <section className="panel" aria-labelledby="key-heading">
      <div className="panel-kicker">Bring your own key</div>
      <h2 id="key-heading">Gemini API key</h2>
      <p className="panel-copy">
        The key stays in this browser. Scoring sends it only to{' '}
        <code>generativelanguage.googleapis.com</code>, in the <code>x-goog-api-key</code> header.
        This demo ships without a key.
      </p>
      <label className="field-label" htmlFor="api-key">
        Key
      </label>
      <div className="key-row">
        <input
          id="api-key"
          className="text-input mono"
          type={revealed ? 'text' : 'password'}
          name="gemini-api-key"
          autoComplete="off"
          spellCheck={false}
          placeholder="Paste a Gemini API key"
          value={apiKey}
          onChange={(event) => onChange(event.target.value)}
        />
        <button type="button" className="button button-ghost" onClick={onToggleReveal}>
          {revealed ? 'Hide' : 'Show'}
        </button>
      </div>
      <label className="check-line">
        <input
          type="checkbox"
          checked={persist}
          onChange={(event) => onPersist(event.target.checked)}
        />
        <span>Keep this key on this device</span>
      </label>
      <p className="fine">
        {persist
          ? 'Stored in local storage on this browser until you press Clear.'
          : 'Stored in session storage for this tab. Closing the tab drops it.'}
      </p>
      <div className="row-actions">
        <button type="button" className="button button-ghost" onClick={onClear}>
          Clear key
        </button>
        <a className="text-link" href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">
          Create a key in AI Studio
        </a>
      </div>
    </section>
  )
}

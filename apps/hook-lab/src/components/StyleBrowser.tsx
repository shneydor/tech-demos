import { useState } from 'react'
import { ENTRIES, STYLES } from '../lib/catalog.ts'
import { whyItWorks } from '../lib/styleNotes.ts'
import { CopyButton, FitBadge, Switch, TemplateText } from './shared.tsx'

export function StyleBrowser({ onOpen }: { onOpen: (n: number) => void }) {
  const [query, setQuery] = useState('')
  const [hideBait, setHideBait] = useState(false)
  const [openStyle, setOpenStyle] = useState<number>()

  const needle = query.trim().toLowerCase()
  const visible = STYLES.filter((style) => !hideBait || style.fit !== 'low').flatMap((style) => {
    if (!needle) return [{ style, templates: style.templates }]
    const templates = style.name.toLowerCase().includes(needle)
      ? style.templates
      : style.templates.filter(
          ({ n, text }) => text.toLowerCase().includes(needle) || needle.replace('#', '') === String(n),
        )
    return templates.length > 0 ? [{ style, templates }] : []
  })
  const count = visible.reduce((sum, { templates }) => sum + templates.length, 0)

  return (
    <>
      <div className="toolbar">
        <label className="field search">
          <span>Search {ENTRIES.length} templates</span>
          <input
            type="search"
            value={query}
            placeholder="mistake, client, #57"
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <Switch checked={hideBait} onChange={setHideBait}>
          Hide engagement-bait styles
        </Switch>
        <p className="count" aria-live="polite">
          {count} {count === 1 ? 'template' : 'templates'} in {visible.length} {visible.length === 1 ? 'style' : 'styles'}
        </p>
      </div>

      {visible.length === 0 ? (
        <div className="empty">
          <h2>No template mentions “{query.trim()}”.</h2>
          {hideBait && <p>Low-fit styles are hidden, so a match there would not show.</p>}
          <button type="button" className="button" onClick={() => setQuery('')}>
            Clear search
          </button>
        </div>
      ) : (
        <ul className="styles">
          {visible.map(({ style, templates }) => {
            const open = needle !== '' || openStyle === style.style
            const panelId = `style-${style.style}`
            const body = (
              <>
                <span className="style-top">
                  <span className="range">
                    #{style.range[0]}–{style.range[1]}
                  </span>
                  <FitBadge fit={style.fit} />
                </span>
                <span className="style-name">{style.name}</span>
                <span className="style-why">{whyItWorks(style)}</span>
              </>
            )
            return (
              <li key={style.style} className={open ? 'style open' : 'style'}>
                {needle ? (
                  <div className="style-head">{body}</div>
                ) : (
                  <button
                    type="button"
                    className="style-head"
                    aria-expanded={open}
                    aria-controls={panelId}
                    onClick={() => setOpenStyle(open ? undefined : style.style)}
                  >
                    {body}
                  </button>
                )}
                {open && (
                  <div id={panelId} className="style-panel">
                    <p className="check">
                      <strong>Fit note:</strong> {style.fit_note}
                    </p>
                    <ul className="templates">
                      {templates.map(({ n, text }) => (
                        <li key={n}>
                          <span className="number">#{n}</span>
                          <p>
                            <TemplateText text={text} />
                          </p>
                          <span className="row-actions">
                            <CopyButton text={text} />
                            <button type="button" className="button quiet" onClick={() => onOpen(n)}>
                              Fill in
                            </button>
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </>
  )
}

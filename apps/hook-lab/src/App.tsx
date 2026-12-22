import { useEffect, useState } from 'react'
import { Playground, type PlaygroundState } from './components/Playground.tsx'
import { Rewriter } from './components/Rewriter.tsx'
import { StyleBrowser } from './components/StyleBrowser.tsx'
import { ENTRIES, SOURCE_URL, STYLES } from './lib/catalog.ts'
import type { Values } from './lib/template.ts'

const VIEWS = [
  { id: 'rewrite', label: 'Rewriter' },
  { id: 'styles', label: `${STYLES.length} styles` },
  { id: 'playground', label: 'Playground' },
] as const

type ViewId = (typeof VIEWS)[number]['id']

function viewFromHash(): ViewId {
  const id = window.location.hash.slice(1)
  return VIEWS.find((view) => view.id === id)?.id ?? 'rewrite'
}

export default function App() {
  const [view, setView] = useState<ViewId>(viewFromHash)
  const [playground, setPlayground] = useState<PlaygroundState>({ n: 57, values: [] })
  const [incoming, setIncoming] = useState<{ draft: string; id: number }>()

  useEffect(() => {
    const onHashChange = () => setView(viewFromHash())
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  const go = (next: ViewId) => {
    window.location.hash = next
    setView(next)
    window.scrollTo({ top: 0 })
  }

  const openInPlayground = (n: number, values: Values = []) => {
    setPlayground({ n, values: [...values] })
    go('playground')
  }

  const sendToRewriter = (draft: string) => {
    setIncoming((last) => ({ draft, id: (last?.id ?? 0) + 1 }))
    go('rewrite')
  }

  return (
    <>
      <header className="masthead">
        <div className="masthead-top">
          <h1>Hook Lab</h1>
          <p className="credit">
            Templates by <strong>William Salim (@WillStrategist)</strong>, from{' '}
            <a href={SOURCE_URL} target="_blank" rel="noreferrer">
              500 Timeless Hooks
            </a>
            . This page carries {ENTRIES.length} of them.
          </p>
        </div>
        <nav aria-label="Views">
          {VIEWS.map(({ id, label }) => (
            <a
              key={id}
              href={`#${id}`}
              aria-current={view === id ? 'page' : undefined}
              onClick={(event) => {
                if (event.metaKey || event.ctrlKey || event.shiftKey) return
                event.preventDefault()
                go(id)
              }}
            >
              {label}
            </a>
          ))}
        </nav>
      </header>

      <main>
        <section hidden={view !== 'rewrite'} aria-label="Rewriter">
          <Rewriter incoming={incoming} onOpen={openInPlayground} />
        </section>
        <section hidden={view !== 'styles'} aria-label="Styles">
          <StyleBrowser onOpen={openInPlayground} />
        </section>
        <section hidden={view !== 'playground'} aria-label="Playground">
          <Playground state={playground} onChange={setPlayground} onSend={sendToRewriter} />
        </section>
      </main>

      <footer>
        No model is called and nothing you type leaves this page. The “why it works” lines are Hook
        Lab’s notes, not William Salim’s. Fit ratings and fit notes describe the voice of Nir
        Shney-dor, whose demo this is.
      </footer>
    </>
  )
}

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { QUADRANT_INFO } from '../lib/rubric'
import type { Quadrant, Source } from '../lib/types'

export function QuadrantTag({ quadrant }: { quadrant: Quadrant }) {
  return (
    <span className="qtag">
      <i className={`swatch ${quadrant}`} aria-hidden="true" />
      {QUADRANT_INFO[quadrant].label}
    </span>
  )
}

export function SourceTag({ source }: { source: Source }) {
  if (source === 'user') return null
  return (
    <span className="source-tag">
      {source === 'example' ? 'Example data' : 'Template values'}
    </span>
  )
}

export function FileCard({
  name,
  actions,
  children,
  className = '',
}: {
  name: string
  actions?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <section className={`file ${className}`} aria-label={name}>
      <div className="file-head">
        <span className="file-tab">{name}</span>
        {actions && <div className="file-actions">{actions}</div>}
      </div>
      <div className="file-body">{children}</div>
    </section>
  )
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}

export function CopyButton({
  text,
  label,
  primary = false,
}: {
  text: string
  label: string
  primary?: boolean
}) {
  const [state, setState] = useState<'idle' | 'done' | 'failed'>('idle')
  const timer = useRef<number>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])

  const onClick = async () => {
    setState((await copyText(text)) ? 'done' : 'failed')
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setState('idle'), 2200)
  }

  return (
    <button type="button" className={primary ? 'btn primary' : 'btn'} onClick={onClick}>
      <span aria-live="polite">
        {state === 'done' ? 'Copied' : state === 'failed' ? 'Copy blocked, select the text' : label}
      </span>
    </button>
  )
}

export function EmptyView({
  title,
  children,
  onExample,
}: {
  title: string
  children: ReactNode
  onExample: () => void
}) {
  return (
    <div className="empty-view">
      <h2>{title}</h2>
      <p>{children}</p>
      <div className="row">
        <a className="btn primary" href="#tasks">
          Add a task
        </a>
        <button type="button" className="btn" onClick={onExample}>
          Load the example week
        </button>
      </div>
    </div>
  )
}

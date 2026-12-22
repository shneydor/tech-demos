import { useEffect, useState } from 'react'
import type { Fit } from '../lib/catalog.ts'
import { parseTemplate } from '../lib/template.ts'
import type { Flag } from '../lib/voiceGuard.ts'

export function FitBadge({ fit }: { fit: Fit }) {
  return <span className={`fit fit-${fit}`}>{fit} fit</span>
}

export function TemplateText({ text }: { text: string }) {
  return parseTemplate(text).map((part, i) =>
    part.kind === 'text' ? (
      <span key={i}>{part.value}</span>
    ) : (
      <span key={i} className="slot">
        [{part.label}]
      </span>
    ),
  )
}

export function CopyButton({ text, label = 'Copy', primary = false }: { text: string; label?: string; primary?: boolean }) {
  const [status, setStatus] = useState<'idle' | 'copied' | 'failed'>('idle')

  useEffect(() => {
    if (status === 'idle') return
    const timer = window.setTimeout(() => setStatus('idle'), 1800)
    return () => window.clearTimeout(timer)
  }, [status])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setStatus('copied')
    } catch {
      setStatus('failed')
    }
  }

  return (
    <button type="button" className={primary ? 'button primary' : 'button'} onClick={copy}>
      <span aria-live="polite">
        {status === 'copied' ? 'Copied' : status === 'failed' ? 'Copy blocked' : label}
      </span>
    </button>
  )
}

export function VoiceBadge({ flags }: { flags: Flag[] }) {
  return flags.length === 0 ? (
    <span className="voice voice-pass">Voice guard: pass</span>
  ) : (
    <span className="voice voice-warn">Voice guard: warning</span>
  )
}

export function FlagList({ flags }: { flags: Flag[] }) {
  if (flags.length === 0) return null
  return (
    <ul className="flags">
      {flags.map((flag) => (
        <li key={`${flag.kind}-${flag.match}`}>
          <strong>{flag.kind === 'fit' ? 'Low-fit style.' : `“${flag.match}”`}</strong> {flag.advice}
        </li>
      ))}
    </ul>
  )
}

export function Switch({ checked, onChange, children }: { checked: boolean; onChange: (on: boolean) => void; children: React.ReactNode }) {
  return (
    <label className="switch">
      <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="track" aria-hidden="true" />
      <span className="switch-label">{children}</span>
    </label>
  )
}

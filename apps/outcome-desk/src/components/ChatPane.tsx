import { useRef } from 'react'
import { CHAT_TURN_MINUTES, formatHours, formatMinutes, workHours } from '../lib/replay.ts'

export type ChatMessage = {
  id: number
  role: 'user' | 'assistant'
  text: string
  workMinutes?: number
}

type ChatPaneProps = {
  draft: string
  messages: ChatMessage[]
  prompts: number
  attentionMinutes: number
  writing: boolean
  suggestion: string | null
  onDraft: (value: string) => void
  onSend: () => void
  onUseSuggestion: () => void
  onReset: () => void
}

export function ChatPane({
  draft,
  messages,
  prompts,
  attentionMinutes,
  writing,
  suggestion,
  onDraft,
  onSend,
  onUseSuggestion,
  onReset,
}: ChatPaneProps) {
  const inputRef = useRef<HTMLInputElement>(null)

  return (
    <section className="pane pane-chat" aria-labelledby="chat-title">
      <header className="pane-head">
        <div>
          <p className="pane-kicker">Left · today’s chat</p>
          <h2 id="chat-title">Prompt, then wait</h2>
          <p className="pane-note">
            Each prompt costs {formatMinutes(CHAT_TURN_MINUTES)}. Nothing starts until you ask.
          </p>
        </div>
        <button type="button" className="text-btn" onClick={onReset}>
          Reset
        </button>
      </header>
      <dl className="stats">
        <div>
          <dt>Prompts</dt>
          <dd>{prompts}</dd>
        </div>
        <div>
          <dt>Attention</dt>
          <dd>{formatMinutes(attentionMinutes)}</dd>
        </div>
      </dl>
      <div className="pane-body" aria-live="polite">
        {messages.length === 0 && !writing ? (
          <p className="empty">The thread is empty. Send a prompt. It will answer, then stop.</p>
        ) : null}
        <ol className="log">
          {messages.map((message) => (
            <li key={message.id} className={`bubble bubble-${message.role}`}>
              <p>{message.text}</p>
              {message.role === 'user' ? (
                <p className="fine">{formatMinutes(CHAT_TURN_MINUTES)} of attention</p>
              ) : (
                <p className="fine">
                  Illustrative work · {formatHours(workHours(message.workMinutes ?? 0))}
                  {message.workMinutes === 0 ? ' · nothing further in this script' : ''}
                </p>
              )}
            </li>
          ))}
          {writing ? (
            <li className="bubble bubble-assistant bubble-wait">
              <p>Writing a reply…</p>
            </li>
          ) : null
          }
        </ol>
      </div>
      <form
        className="composer"
        onSubmit={(event) => {
          event.preventDefault()
          onSend()
        }}
      >
        {suggestion ? (
          <button
            type="button"
            className="suggest"
            onClick={() => {
              onUseSuggestion()
              inputRef.current?.focus()
            }}
            disabled={writing}
          >
            <span className="suggest-kicker">Suggested next prompt</span>
            <span>{suggestion}</span>
          </button>
        ) : (
          <p className="suggest-done">The scripted prompts are used up. You can still type. The chat will still wait.</p>
        )}
        <div className="composer-row">
          <label className="sr-only" htmlFor="chat-draft">
            Prompt
          </label>
          <input
            id="chat-draft"
            ref={inputRef}
            value={draft}
            placeholder={writing ? 'Waiting for the reply…' : 'Ask for the next piece'}
            disabled={writing}
            onChange={(event) => onDraft(event.target.value)}
            autoComplete="off"
          />
          <button type="submit" className="send" disabled={writing || draft.trim().length === 0}>
            Send
          </button>
        </div>
      </form>
    </section>
  )
}

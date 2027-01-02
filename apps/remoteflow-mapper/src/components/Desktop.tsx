import { Bot, Check, FileCode2, Mic, SendHorizontal, SquareTerminal, type LucideIcon } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useRef } from "react";
import type { Engine, Snapshot } from "../engine";
import { APP_LABELS, APPS, approvedChanges, visibleDraft, type AppId, type Change } from "../lib/assistant";
import { speechAvailable } from "../lib/dictation";

const APP_ICONS: Record<AppId, LucideIcon> = {
  assistant: Bot,
  editor: FileCode2,
  terminal: SquareTerminal,
};

interface Props {
  engine: Engine;
  snapshot: Snapshot;
  showCursor: boolean;
}

function Diff({ change }: { change: Change }) {
  return (
    <div className="diff">
      <div className="diff-file">{change.file}</div>
      <pre>
        {change.removed.map((line) => (
          <span key={`-${line}`} className="removed">{`- ${line}\n`}</span>
        ))}
        {change.added.map((line) => (
          <span key={`+${line}`} className="added">{`+ ${line}\n`}</span>
        ))}
      </pre>
    </div>
  );
}

function AssistantApp({ engine, snapshot }: Omit<Props, "showCursor">) {
  const { assistant, voice } = snapshot;
  const thread = useRef<HTMLDivElement>(null);
  const openChange = assistant.messages.findLast((message) => message.change && !message.change.approved);
  const waiting = assistant.messages.at(-1)?.role === "user";

  useEffect(() => {
    thread.current?.scrollTo({ top: thread.current.scrollHeight });
  }, [assistant.messages, waiting]);

  const status = !assistant.dictating
    ? voice.notice
    : voice.live === "sample"
      ? `${voice.notice} Typing sample text, not your voice.`.trim()
      : voice.live === "speech"
        ? "Listening through your browser's speech recognition."
        : "Waiting for the microphone.";

  return (
    <div className="assistant">
      <div className="thread" ref={thread} data-testid="thread">
        {assistant.messages.length === 0 && !visibleDraft(assistant) && !assistant.dictating && (
          <div className="empty">
            <h3>Nothing sent yet</h3>
            <p>Press the dictation button on the controller, then send. Replies here are scripted, not a model.</p>
          </div>
        )}
        {assistant.messages.map((message) => (
          <div key={message.id} className={`message ${message.role}`}>
            {message.role === "assistant" && <span className="tag">Scripted reply</span>}
            <p>{message.text}</p>
            {message.change && (
              <>
                <Diff change={message.change} />
                {message.change.approved ? (
                  <span className="approved">
                    <Check size={15} aria-hidden /> Approved
                  </span>
                ) : message === openChange ? (
                  <button
                    type="button"
                    className="mock-button approve"
                    data-hit="Approve"
                    onClick={(event) => engine.desktopAction("approve", event.isTrusted)}
                  >
                    <Check size={15} aria-hidden /> Approve
                  </button>
                ) : (
                  <span className="approved open">Not approved</span>
                )}
              </>
            )}
          </div>
        ))}
        {waiting && <div className="message assistant pending">Preparing a scripted reply</div>}
      </div>
      <div className="composer" data-live={assistant.dictating || undefined}>
        <textarea
          rows={2}
          aria-label="Prompt"
          placeholder="Dictate or type a prompt"
          value={visibleDraft(assistant)}
          onChange={(event) => engine.type(event.target.value)}
        />
        <div className="composer-row">
          <button
            type="button"
            className="mock-button mic-toggle"
            data-hit="Dictation"
            aria-pressed={assistant.dictating}
            onClick={(event) => engine.desktopAction("dictate", event.isTrusted)}
          >
            <Mic size={16} aria-hidden /> {assistant.dictating ? "Stop" : "Dictate"}
          </button>
          <span className="composer-status" role="status">
            {status}
          </span>
          <button
            type="button"
            className="mock-button send"
            data-hit="Send"
            onClick={(event) => engine.desktopAction("send", event.isTrusted)}
          >
            Send <SendHorizontal size={15} aria-hidden />
          </button>
        </div>
      </div>
    </div>
  );
}

function EditorApp({ changes }: { changes: Change[] }) {
  return (
    <div className="mock-page">
      {changes.length === 0 ? (
        <div className="empty">
          <h3>No approved changes</h3>
          <p>Approve a scripted change and it shows up here.</p>
        </div>
      ) : (
        changes.map((change, index) => <Diff key={index} change={change} />)
      )}
    </div>
  );
}

function TerminalApp({ changes }: { changes: Change[] }) {
  return (
    <pre className="mock-terminal">
      {"Simulated terminal. Nothing runs here.\n\n"}
      {changes.map((change) => `applied ${change.file}  +${change.added.length} -${change.removed.length}\n`)}
      {"$ "}
      <span className="caret" />
    </pre>
  );
}

export function Desktop({ engine, snapshot, showCursor }: Props) {
  const { assistant, voice } = snapshot;
  const screen = useRef<HTMLDivElement>(null);
  const pointer = useRef<HTMLDivElement>(null);
  // Kept as a fraction of the screen so it survives a resize.
  const position = useRef({ x: 0.5, y: 0.4 });
  const changes = approvedChanges(assistant);

  /** Places the pointer and marks the control under it. Runs outside React to stay smooth. */
  const place = useCallback((): HTMLElement | null => {
    if (!screen.current || !pointer.current) return null;
    const box = screen.current.getBoundingClientRect();
    const x = position.current.x * screen.current.clientWidth;
    const y = position.current.y * screen.current.clientHeight;
    pointer.current.style.transform = `translate(${x}px, ${y}px)`;
    const thread = screen.current.querySelector(".thread");
    let hit: HTMLElement | null = null;
    for (const element of screen.current.querySelectorAll<HTMLElement>("[data-hit]")) {
      const contains = (rect: DOMRect) =>
        box.left + x >= rect.left && box.left + x <= rect.right && box.top + y >= rect.top && box.top + y <= rect.bottom;
      const visible = !thread?.contains(element) || contains(thread.getBoundingClientRect());
      const over = visible && contains(element.getBoundingClientRect());
      element.toggleAttribute("data-over", over);
      if (over) hit = element;
    }
    return hit;
  }, []);

  useEffect(
    () =>
      engine.registerCursor({
        move: (dx, dy) => {
          if (!screen.current) return;
          const clamp = (value: number) => Math.min(Math.max(value, 0), 0.985);
          position.current = {
            x: clamp(position.current.x + dx / screen.current.clientWidth),
            y: clamp(position.current.y + dy / screen.current.clientHeight),
          };
          place();
        },
        click: () => {
          const hit = place();
          pointer.current?.animate([{ scale: 1 }, { scale: 0.75 }, { scale: 1 }], { duration: 180 });
          hit?.click();
          return hit?.dataset.hit ?? null;
        },
      }),
    [engine, place],
  );

  useLayoutEffect(() => {
    place();
  });

  useEffect(() => {
    if (!screen.current) return;
    const observer = new ResizeObserver(() => place());
    observer.observe(screen.current);
    return () => observer.disconnect();
  }, [place]);

  return (
    <section className="desktop-area" aria-label="Mock desktop">
      <div className="desktop" ref={screen} data-testid="desktop">
        <div className="window">
          <div className="window-bar">
            <strong>{APP_LABELS[assistant.app]}</strong>
            <span>Simulated desktop</span>
          </div>
          {assistant.app === "assistant" && <AssistantApp engine={engine} snapshot={snapshot} />}
          {assistant.app === "editor" && <EditorApp changes={changes} />}
          {assistant.app === "terminal" && <TerminalApp changes={changes} />}
        </div>
        <nav className="dock" aria-label="Mock apps">
          {APPS.map((app) => {
            const Icon = APP_ICONS[app];
            return (
              <button
                key={app}
                type="button"
                data-hit={APP_LABELS[app]}
                aria-pressed={assistant.app === app}
                onClick={(event) => engine.openApp(app, event.isTrusted)}
              >
                <Icon size={18} aria-hidden />
                {APP_LABELS[app]}
              </button>
            );
          })}
        </nav>
        <div className="pointer" ref={pointer} hidden={!showCursor} data-testid="cursor" aria-hidden>
          <svg width="22" height="26" viewBox="0 0 22 26">
            <path d="M2 2v19l5-4.6 3.3 7.4 3.6-1.6-3.3-7.2H18z" fill="#14181b" stroke="#fff" strokeWidth="1.8" />
          </svg>
        </div>
      </div>
      <fieldset className="voice">
        <legend>Dictation source</legend>
        <label>
          <input
            type="radio"
            name="voice"
            checked={voice.preferred === "speech"}
            disabled={!speechAvailable()}
            onChange={() => engine.setVoice("speech")}
          />
          Microphone
        </label>
        <label>
          <input
            type="radio"
            name="voice"
            checked={voice.preferred === "sample"}
            onChange={() => engine.setVoice("sample")}
          />
          Sample text
        </label>
        <p>
          {speechAvailable()
            ? "Microphone uses your browser's Web Speech API, which may send audio to the browser maker's speech service."
            : "This browser has no Web Speech API, so dictation types sample text."}
        </p>
      </fieldset>
    </section>
  );
}

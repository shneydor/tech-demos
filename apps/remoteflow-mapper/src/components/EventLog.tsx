import type { Engine, LogEntry } from "../engine";

const clock = (time: Date): string =>
  `${time.toTimeString().slice(0, 8)}.${String(time.getMilliseconds()).padStart(3, "0")}`;

export function EventLog({ engine, log }: { engine: Engine; log: LogEntry[] }) {
  return (
    <section className="log" aria-labelledby="log-title">
      <header>
        <h2 id="log-title">Event log</h2>
        <button type="button" className="quiet" onClick={engine.clearLog} disabled={log.length === 0}>
          Clear
        </button>
      </header>
      {log.length === 0 ? (
        <p className="log-empty">Every press, key and gamepad button shows up here with the action it triggered.</p>
      ) : (
        <ol tabIndex={0} aria-label="Events, newest first" data-testid="log">
          {log.map((entry) => (
            <li key={entry.id} data-tone={entry.tone} data-source={entry.source}>
              <time dateTime={entry.time.toISOString()}>{clock(entry.time)}</time>
              <span className="log-source">{entry.source}</span>
              <span className="log-input">{entry.input}</span>
              <span className="log-action">{entry.action}</span>
              <span className="log-result">{entry.result}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

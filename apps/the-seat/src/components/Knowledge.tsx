import { useState } from "react";
import { backlinks, parseThread, resolveLink } from "../lib/notes";
import { store } from "../lib/store";
import { ago } from "../lib/text";
import type { Files, SeatState } from "../lib/types";
import { noteHref } from "./InHand";

const GROUPS: [string, (path: string) => boolean][] = [
  ["What matters now", (p) => !p.includes("/")],
  ["threads/", (p) => p.startsWith("threads/")],
  ["sources/", (p) => p.startsWith("sources/")],
  ["events/", (p) => p.startsWith("events/")],
];

export function Knowledge({ path, state, now }: { path: string; state: SeatState; now: number }) {
  const { files } = state;
  const open = path in files ? path : "index.md";
  const { lastRunAt, lastFiled } = state.librarian;
  const report = lastFiled.filter((l) => !l.includes(".md"));
  return (
    <div className="knowledge">
      <h1>Knowledge</h1>
      <p className="lede">Plain text, shared by every agent. The Librarian keeps it in order, so you never file anything.</p>
      <p className="aside-text">
        The Librarian last ran {ago(lastRunAt, now)}.{report.length > 0 && ` ${report.join(". ")}.`}
      </p>
      <div className="shelf">
        <nav aria-label="Notes">
          {GROUPS.map(([label, belongs]) => (
            <div key={label}>
              <h2>{label}</h2>
              <ul>
                {Object.keys(files)
                  .filter(belongs)
                  .sort()
                  .map((p) => (
                    <li key={p}>
                      <a href={noteHref(p)} aria-current={p === open ? "page" : undefined} data-fresh={lastFiled.includes(p) || undefined}>
                        {p.split("/").at(-1)}
                      </a>
                    </li>
                  ))}
              </ul>
            </div>
          ))}
        </nav>
        <Note key={open} path={open} files={files} />
      </div>
    </div>
  );
}

function Note({ path, files }: { path: string; files: Files }) {
  const [draft, setDraft] = useState<string | null>(null);
  const isLog = path.startsWith("events/");
  const from = backlinks(files, path);
  return (
    <section className="note" aria-label={path}>
      <div className="note-bar">
        <code>{path}</code>
        {isLog ? (
          <span>One line per event. It is never rewritten.</span>
        ) : draft === null ? (
          <button type="button" className="link" onClick={() => setDraft(files[path])}>
            Correct this note
          </button>
        ) : (
          <span className="note-actions">
            <button
              type="button"
              className="link"
              onClick={() => {
                store.dispatch({ type: "correct", path, text: draft });
                setDraft(null);
              }}
            >
              Save
            </button>
            <button type="button" className="link" onClick={() => setDraft(null)}>
              Cancel
            </button>
          </span>
        )}
      </div>
      {draft === null ? (
        <pre>
          {(isLog ? newestFirst(files[path]) : files[path].trimEnd().split("\n")).map((line, i) => (
            <Line key={i} line={line} files={files} />
          ))}
        </pre>
      ) : (
        <textarea value={draft} onChange={(e) => setDraft(e.target.value)} spellCheck={false} aria-label={`Text of ${path}`} rows={Math.min(40, draft.split("\n").length + 2)} />
      )}
      {from.length > 0 && (
        <p className="backlinks">
          Linked from{" "}
          {from.map((p, i) => (
            <span key={p}>
              {i > 0 && ", "}
              <a href={noteHref(p)}>{p.startsWith("threads/") ? parseThread(p.slice(8, -3), files[p]).title : p}</a>
            </span>
          ))}
        </p>
      )}
    </section>
  );
}

const newestFirst = (log: string) => log.trimEnd().split("\n").reverse();

function Line({ line, files }: { line: string; files: Files }) {
  const kind = line.startsWith("#") ? "heading" : line.startsWith("- ~~") ? "old" : line === "---" ? "rule" : undefined;
  const parts = line.split(/(\[\[[^\]]+\]\]|^- (?:~~)?\[\w+\]|~~)/).filter((p) => p && p !== "~~");
  return (
    <span className="line" data-kind={kind}>
      {parts.map((part, i) => {
        const link = /^\[\[([^\]]+)\]\]$/.exec(part);
        if (link) {
          const target = resolveLink(files, link[1]);
          return target ? (
            <a key={i} href={noteHref(target)}>
              {part}
            </a>
          ) : (
            <span key={i} className="gap" title="No note here yet">
              {part}
            </span>
          );
        }
        if (/^- (~~)?\[\w+\]$/.test(part)) return <b key={i}>{part.replace("~~", "")}</b>;
        // Only the replaced words are struck. The date and the reason stay readable.
        if (kind === "old" && i === 1) return <span key={i}> <s>{part.trim()}</s></span>;
        return part;
      })}
      {"\n"}
    </span>
  );
}

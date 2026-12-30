import { useState } from "react";
import { scoreItem } from "../lib/attention";
import { AGENT_NAMES } from "../lib/librarian";
import { parseThread, threadPath } from "../lib/notes";
import { store } from "../lib/store";
import { ago } from "../lib/text";
import type { Brief, InHand as What, Item, Job, Resume, Result, SeatState } from "../lib/types";
import { Drawing } from "./Drawing";

const take = (what: What) => store.dispatch({ type: "take", what });

export function noteHref(path: string) {
  return `#knowledge/${path}`;
}

export function InHand({ state, now }: { state: SeatState; now: number }) {
  const h = state.inHand;
  if (h?.kind === "item") {
    const item = state.items.find((i) => i.id === h.id);
    if (item) return <ItemCard key={item.id} item={item} now={now} />;
  }
  if (h?.kind === "job") {
    const job = state.jobs.find((j) => j.id === h.id);
    if (job) return <JobCard job={job} now={now} />;
  }
  if (h?.kind === "thread") return <ThreadCard slug={h.slug} state={state} />;
  if (h?.kind === "resume" && state.resume) return <ResumeCard resume={state.resume} state={state} />;
  return (
    <div className="empty">
      <Drawing />
      <h1>Nothing in hand</h1>
      <p>Hold the button and say what is on your mind.</p>
    </div>
  );
}

function Origin({ slug, title, children }: { slug: string; title: string; children?: React.ReactNode }) {
  return (
    <p className="origin">
      <button type="button" className="link" onClick={() => take({ kind: "thread", slug })}>
        {title}
      </button>
      {children}
    </p>
  );
}

export function ResultBody({ result }: { result: Result }) {
  return (
    <>
      {result.standIn && <p className="stand-in">Stand-in result. No model or search ran.</p>}
      {result.lines.map((line) => (
        <p key={line}>{line}</p>
      ))}
      {result.passages?.map((p) => (
        <blockquote key={p.label}>
          <span className="passage-label">{p.label}</span>
          <p>{p.text}</p>
        </blockquote>
      ))}
      {result.table && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                {result.table.head.map((h) => (
                  <th key={h} scope="col">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {result.table.rows.map((row) => (
                <tr key={row[0]}>
                  {row.map((cell, i) => (i === 0 ? <th key={cell} scope="row">{cell}</th> : <td key={cell}>{cell}</td>))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

function ItemCard({ item, now }: { item: Item; now: number }) {
  const [note, setNote] = useState("");
  const answer = (a: "yes" | "no" | number) => store.dispatch({ type: "answer", id: item.id, answer: a });
  const redirect = (text: string) => text.trim() && store.dispatch({ type: "redirect", id: item.id, note: text });
  const settled = item.resolvedAt !== undefined;

  if (item.kind === "proposal") {
    return (
      <article className="card proposal">
        <Origin slug={item.thread} title={item.threadTitle} />
        <h1>{item.ask}</h1>
        <p className="aside-text">Nothing starts until you say yes.</p>
        {!settled && (
          <div className="actions">
            <button type="button" className="solid" onClick={() => answer("yes")}>
              Yes
            </button>
            <button type="button" className="outline" onClick={() => answer("no")}>
              Not now
            </button>
          </div>
        )}
      </article>
    );
  }

  const choices = item.choices ?? [];
  return (
    <article className="card">
      <Origin slug={item.thread} title={item.threadTitle}>
        {" "}
        from the {AGENT_NAMES[item.agent]}, {ago(item.createdAt, now)}
      </Origin>
      <h1>{item.result?.title}</h1>
      {item.result && <ResultBody result={item.result} />}
      {!settled && (
        <div className="ask">
          {item.ask && (
            <>
              <h2>{item.ask}</h2>
              <p className="reasons">{scoreItem(item, now).reasons.join(". ")}.</p>
            </>
          )}
          <div className="actions">
            {choices.map((c, i) => (
              <button type="button" className="solid" key={c.label} onClick={() => answer(i)}>
                {c.label}
              </button>
            ))}
            {item.kind === "result" ? (
              <button type="button" className="solid" onClick={() => store.dispatch({ type: "seen", id: item.id })}>
                Got it
              </button>
            ) : (
              <button type="button" className="outline" onClick={() => answer("no")}>
                {choices.length > 1 ? "Neither" : "Leave it"}
              </button>
            )}
            <button type="button" className="quiet" onClick={() => take(null)}>
              Set aside
            </button>
          </div>
          <form
            className="redirect"
            onSubmit={(e) => {
              e.preventDefault();
              redirect(note);
            }}
          >
            <span id="send-back">Send it back</span>
            {item.redirects?.map((r) => (
              <button type="button" className="outline small" key={r} onClick={() => redirect(r)}>
                {r}
              </button>
            ))}
            <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="or say what to change" aria-labelledby="send-back" maxLength={200} />
          </form>
        </div>
      )}
    </article>
  );
}

export function jobProgress(job: Job, now: number) {
  if (job.status === "queued") return { step: 0, label: "Waiting for its turn", part: 0 };
  const step = Math.min(job.steps.length - 1, Math.max(0, Math.floor((now - job.startedAt) / job.stepMs)));
  const part = Math.min(1, Math.max(0, (now - job.startedAt) / (job.steps.length * job.stepMs)));
  return { step, label: job.steps[step], part };
}

function JobCard({ job, now }: { job: Job; now: number }) {
  const { step } = jobProgress(job, now);
  const done = job.status === "done" || job.status === "blocked";
  return (
    <article className="card">
      <Origin slug={job.thread} title={job.threadTitle} />
      <h1>{job.title}</h1>
      <p className="aside-text">
        {job.status === "queued"
          ? `The ${AGENT_NAMES[job.agent]} is busy and will start this next.`
          : done
            ? `The ${AGENT_NAMES[job.agent]} has finished.`
            : `The ${AGENT_NAMES[job.agent]} is working. You can carry on with something else.`}
      </p>
      <ol className="steps">
        {job.steps.map((label, i) => {
          const s = done || i < step ? "done" : job.status === "working" && i === step ? "now" : "next";
          return (
            <li key={label} data-state={s} aria-current={s === "now" ? "step" : undefined}>
              {label}
            </li>
          );
        })}
      </ol>
      <div className="actions">
        <button type="button" className="quiet" onClick={() => take(null)}>
          Set aside
        </button>
      </div>
    </article>
  );
}

const BRIEF: [keyof Brief, string][] = [
  ["reached", "Reached"],
  ["settled", "Settled"],
  ["assumed", "Assumed"],
  ["open", "Open"],
  ["delegated", "Delegated"],
  ["changed", "Changed"],
  ["next", "Next"],
];

function ThreadCard({ slug, state }: { slug: string; state: SeatState }) {
  const path = threadPath(slug);
  if (!(path in state.files)) {
    return (
      <article className="card">
        <h1>A new line of thought</h1>
        <p className="aside-text">The Librarian is writing the first note.</p>
      </article>
    );
  }
  const t = parseThread(slug, state.files[path]);
  const rows = BRIEF.filter(([key]) => t.brief[key]);
  const waiting = state.items.filter((i) => i.thread === slug && i.resolvedAt === undefined);
  const fresh = state.events.some((e) => e.thread === slug && !e.filed);
  return (
    <article className="card">
      <p className="origin">Where it stands{t.status === "dormant" ? ", gone quiet" : ""}</p>
      <h1>{t.title}</h1>
      <p>{t.intent}</p>
      {rows.length > 0 && (
        <dl className="brief">
          {rows.map(([key, label]) => (
            <div key={key}>
              <dt>{label}</dt>
              <dd>{t.brief[key]}</dd>
            </div>
          ))}
        </dl>
      )}
      <p className="aside-text">{fresh ? "The Librarian is filing what you just said." : "The Librarian keeps this up to date."}</p>
      <div className="actions">
        {waiting.map((i) => (
          <button type="button" className="solid" key={i.id} onClick={() => take({ kind: "item", id: i.id })}>
            {i.kind === "result" ? "See the result" : `Answer the ${AGENT_NAMES[i.agent]}`}
          </button>
        ))}
        <a className="outline" href={noteHref(path)}>
          Read the note
        </a>
        {t.related.map((r) => (
          <button type="button" className="outline" key={r} onClick={() => take({ kind: "thread", slug: r })}>
            See {parseThread(r, state.files[threadPath(r)] ?? "").title}
          </button>
        ))}
        <button type="button" className="quiet" onClick={() => take(null)}>
          Set aside
        </button>
      </div>
    </article>
  );
}

function ResumeCard({ resume, state }: { resume: Resume; state: SeatState }) {
  const goTo = (slug: string) => take({ kind: "thread", slug });
  return (
    <article className="card resume">
      <h1>Where were we?</h1>
      <p className="spoken">{resume.spoken}</p>
      {resume.waiting.length > 0 && (
        <section>
          <h2>Waiting on you</h2>
          <ul className="rows needs">
            {resume.waiting.map((w) => {
              const item = state.items.find((i) => i.thread === w.slug && i.ask === w.ask && i.resolvedAt === undefined);
              return (
                <li key={w.slug + w.ask}>
                  <button type="button" onClick={() => (item ? take({ kind: "item", id: item.id }) : goTo(w.slug))}>
                    <strong>{w.ask}</strong>
                    <span>
                      {w.agent}, {w.title}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}
      {resume.changed.length > 0 && (
        <section>
          <h2>Changed since you last asked</h2>
          <ul className="rows">
            {resume.changed.map((c) => (
              <li key={c.slug}>
                <button type="button" onClick={() => goTo(c.slug)}>
                  <strong>{c.title}</strong>
                  <span>{c.text}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section>
        <h2>Open threads</h2>
        <ul className="rows">
          {resume.threads.map((t) => (
            <li key={t.slug} data-dormant={t.dormant || undefined}>
              <button type="button" onClick={() => goTo(t.slug)}>
                <strong>
                  {t.title}
                  {t.dormant && " (quiet)"}
                </strong>
                <span>{t.open ? `Still open: ${t.open}` : (t.reached ?? "Just started.")}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>
      {resume.decisions.length > 0 && (
        <section>
          <h2>Recent decisions</h2>
          <ul className="rows">
            {resume.decisions.map((d) => (
              <li key={d.slug + d.text}>
                <button type="button" onClick={() => goTo(d.slug)}>
                  <strong>{d.text}</strong>
                  <span>
                    {d.title}, {d.date}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      <p className="read-from">
        Built from{" "}
        {resume.readFrom.map((path, i) => (
          <span key={path}>
            {i > 0 && ", "}
            <a href={noteHref(path)}>{path}</a>
          </span>
        ))}
      </p>
    </article>
  );
}

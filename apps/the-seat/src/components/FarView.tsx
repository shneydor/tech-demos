import { useEffect, useMemo, useState } from "react";
import { rankAttention } from "../lib/attention";
import { AGENT_NAMES } from "../lib/librarian";
import { readThreads } from "../lib/notes";
import { useNow, useSeat } from "../lib/store";
import { ago, clock, parseStamp } from "../lib/text";
import type { AgentId, SeatState, ThreadNote, WorkerId } from "../lib/types";
import { jobProgress } from "./InHand";

const WORKERS: WorkerId[] = ["researcher", "writer", "builder", "scheduler"];

export function FarView() {
  const { state, live, leading } = useSeat();
  const now = useNow();
  const ranked = rankAttention(state.items, now);
  const threads = useMemo(() => readThreads(state.files), [state.files]);
  const today = state.events.filter((e) => now - e.at < 86_400_000);
  const held = today.filter((e) => e.level <= 2).length;
  const listening = live.mode !== "idle";

  return (
    <div className="far">
      <header>
        <div className="goal" data-live={listening || undefined}>
          <p className="label">{listening ? (live.mode === "typing" ? "Hearing you" : "Listening") : "What this is for"}</p>
          <h1>{listening ? live.text || "…" : state.goal.text}</h1>
        </div>
        <time className="clock">{clock(now)}</time>
      </header>

      <section className="needs-you" aria-labelledby="needs">
        <h2 id="needs">Needs you</h2>
        {ranked.length === 0 && <p className="calm">Nothing. The room is yours.</p>}
        <ol>
          {ranked.slice(0, 3).map(({ item, reasons, level }, i) => (
            <li key={item.id} data-level={level} data-top={i === 0 || undefined}>
              <strong>{item.ask || item.result?.title}</strong>
              <span>{item.threadTitle}</span>
              <span className="why">{reasons.join(". ")}.</span>
            </li>
          ))}
        </ol>
        <p className="held">
          {ranked.length > 3 && `${ranked.length - 3} more waiting. `}
          {held} of {today.length} events today stopped before they reached you.
        </p>
      </section>

      <section className="grid" aria-labelledby="agents">
        <h2 id="agents">Agents</h2>
        <ul className="workers">
          {WORKERS.map((id) => (
            <Worker key={id} id={id} state={state} now={now} />
          ))}
        </ul>
        <ul className="keepers">
          {(["coordinator", "librarian", "watchdog"] as const).map((id) => (
            <Keeper key={id} id={id} state={state} now={now} />
          ))}
        </ul>
      </section>

      <section className="lines" aria-labelledby="threads">
        <h2 id="threads">Threads</h2>
        <ul>
          {threads.slice(0, 5).map((t) => (
            <ThreadLine key={t.slug} thread={t} state={state} now={now} />
          ))}
        </ul>
        <div className="axis" aria-hidden="true">
          {AXIS.map(([label, age]) => (
            <span key={label} style={{ left: `${place(age)}%` }}>
              {label}
            </span>
          ))}
        </div>
      </section>

      <section className="recent" aria-labelledby="recent">
        <h2 id="recent">Recent</h2>
        <ul>
          {state.events.slice(-5).reverse().map((e) => (
            <li key={e.id} data-level={e.level}>
              <time>{ago(e.at, now)}</time>
              <span>
                <b>{e.source === "you" ? "You" : e.source}</b> {e.text}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <footer>
        <span>Example day. The agents are simulated. Unofficial, after Matt Wood's essay The Seat.</span>
        {leading && (
          <a href="./" target="_blank" rel="noopener">
            Open the near view to talk
          </a>
        )}
        <FullScreen />
      </footer>
    </div>
  );
}

function Worker({ id, state, now }: { id: WorkerId; state: SeatState; now: number }) {
  const jobs = state.jobs.filter((j) => j.agent === id);
  const working = jobs.find((j) => j.status === "working");
  const question = state.items.filter((i) => i.agent === id && i.kind === "question" && i.resolvedAt === undefined);
  const last = jobs.filter((j) => j.status === "done").at(-1);
  const queued = jobs.filter((j) => j.status === "queued").length;
  const proposal = state.items.find((i) => i.agent === id && i.kind === "proposal" && i.resolvedAt === undefined);

  if (working) {
    const p = jobProgress(working, now);
    return (
      <li data-status="working">
        <Head id={id} status={queued ? `Working, ${queued} next` : "Working"} />
        <p>{working.title}</p>
        <p className="step">{p.label}</p>
        <div className="progress" aria-hidden="true">
          {working.steps.map((s, i) => (
            <i key={s} data-on={i < p.step || undefined} data-now={i === p.step || undefined} />
          ))}
        </div>
      </li>
    );
  }
  if (question.length) {
    return (
      <li data-status="blocked">
        <Head id={id} status="Waiting on you" />
        <p>{question[0].ask}</p>
        {question.length > 1 && <p className="step">And {question.length - 1} more</p>}
      </li>
    );
  }
  return (
    <li data-status={proposal ? "ready" : "idle"}>
      <Head id={id} status={proposal ? "Ready" : "Free"} />
      <p>{proposal ? "Waiting for your yes" : last ? `Last: ${last.title}` : "Ready for work"}</p>
    </li>
  );
}

function Head({ id, status }: { id: AgentId; status: string }) {
  return (
    <div className="head">
      <h3>{AGENT_NAMES[id]}</h3>
      <span>{status}</span>
    </div>
  );
}

function countdown(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

function Keeper({ id, state, now }: { id: "coordinator" | "librarian" | "watchdog"; state: SeatState; now: number }) {
  const unfiled = state.events.filter((e) => !e.filed).length;
  const running = state.jobs.filter((j) => j.status === "working").length;
  const justFiled = now - state.librarian.lastRunAt < 6000;
  let busy = false;
  let text = "";
  if (id === "coordinator") {
    busy = running > 0;
    text = running ? `Watching ${running} ${running === 1 ? "job" : "jobs"}` : "No jobs out";
  } else if (id === "librarian") {
    busy = unfiled > 0 || justFiled;
    const report = state.librarian.lastFiled.find((l) => !l.includes(".md"));
    text = unfiled
      ? `Filing ${unfiled} new ${unfiled === 1 ? "line" : "lines"}`
      : justFiled
        ? (report ?? "Notes are up to date")
        : `Next pass in ${countdown(state.librarian.dueAt - now)}`;
  } else {
    text = `Next check in ${countdown(state.watchdog.dueAt - now)}`;
  }
  return (
    <li data-status={busy ? "working" : "idle"}>
      <h3>{AGENT_NAMES[id]}</h3>
      <p>{text}</p>
    </li>
  );
}

const HOUR = 3_600_000;
const SPAN = 30 * 24 * HOUR;
/** Log scale: the last hour gets as much room as the last week. */
const place = (age: number) => {
  const soft = HOUR / 6;
  return 100 * (1 - Math.min(1, Math.log1p(Math.max(0, age) / soft) / Math.log1p(SPAN / soft)));
};
const AXIS: [string, number][] = [
  ["a week", 7 * 24 * HOUR],
  ["a day", 24 * HOUR],
  ["an hour", HOUR],
  ["now", 0],
];

function ThreadLine({ thread, state, now }: { thread: ThreadNote; state: SeatState; now: number }) {
  const known = [...new Set(thread.knowledge.map((k) => k.date))].map(parseStamp);
  const events = state.events.filter((e) => e.thread === thread.slug);
  const marks = [...known.filter((at) => at > 0 && !events.some((e) => Math.abs(e.at - at) < 12 * HOUR)), ...events.map((e) => e.at)];
  const working = state.jobs.some((j) => j.thread === thread.slug && j.status === "working");
  const waiting = state.items.some((i) => i.thread === thread.slug && i.resolvedAt === undefined && i.kind !== "result");
  const start = place(now - Math.min(...marks, now));
  const end = thread.status === "dormant" ? place(now - parseStamp(thread.lastTouched)) : 100;
  return (
    <li data-status={thread.status === "dormant" ? "dormant" : waiting ? "blocked" : working ? "working" : "active"}>
      <h3>{thread.title}</h3>
      <div className="track">
        <i className="stroke" style={{ left: `${start}%`, right: `${100 - end}%` }} />
        {marks.map((at, i) => (
          <i key={`${at}-${i}`} className="mark" data-new={now - at < 8000 || undefined} style={{ left: `${place(now - at)}%` }} />
        ))}
        {thread.status !== "dormant" && <i className="tip" />}
      </div>
    </li>
  );
}

function FullScreen() {
  const [full, setFull] = useState(!!document.fullscreenElement);
  useEffect(() => {
    const update = () => setFull(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", update);
    return () => document.removeEventListener("fullscreenchange", update);
  }, []);
  if (full || !document.fullscreenEnabled) return null;
  return (
    <button type="button" onClick={() => void document.documentElement.requestFullscreen()}>
      Full screen
    </button>
  );
}

import type { Activity, Brief, Files, Item, Job, KnowledgeLine, SeatEvent, ThreadNote } from "./types";
import { indexOrder, parseThread, renderThread, threadPath } from "./notes";
import { matchThreads } from "./router";
import { dateStamp, endWithStop, parseStamp, sentenceCase, subjectTokens, timeStamp } from "./text";

export const DORMANT_AFTER = 14 * 86_400_000;
export const AGENT_NAMES = {
  researcher: "Researcher",
  writer: "Writer",
  builder: "Builder",
  scheduler: "Scheduler",
  coordinator: "Coordinator",
  librarian: "Librarian",
  watchdog: "Watchdog",
} as const;

export interface FilingInput {
  files: Files;
  events: SeatEvent[];
  jobs: Job[];
  items: Item[];
  now: number;
  /** Agent news after this moment goes under "Changed" in a brief. */
  since: number;
}

export interface FilingResult {
  files: Files;
  events: SeatEvent[];
  /** Notes that were written this run. */
  touched: string[];
  /** Plain lines about what was made, linked, or replaced. */
  report: string[];
}

/**
 * Moves new events into the log, then rewrites the notes they touch.
 * It adds, links, and marks. It never deletes a note or a line of knowledge.
 */
export function fileEvents(input: FilingInput): FilingResult {
  const { now } = input;
  const files: Files = { ...input.files };
  const fresh = input.events.filter((e) => !e.filed);
  const report: string[] = [];
  const threads = new Map<string, ThreadNote>();
  for (const path of Object.keys(files)) {
    if (path.startsWith("threads/")) threads.set(path.slice(8, -3), parseThread(path.slice(8, -3), files[path]));
  }
  const dirty = new Set<string>();
  const touchedAt = new Map<string, number>();

  for (const event of fresh) {
    appendToLog(files, event);
    if (event.knowledge?.kind === "preference") addPreference(files, event);
    if (!event.thread) continue;
    let thread = threads.get(event.thread);
    if (!thread) {
      if (!event.newTitle) continue;
      thread = newThread(event.thread, event.newTitle, event);
      threads.set(event.thread, thread);
      report.push(`Started ${thread.title}`);
    }
    if (event.level >= 2) {
      if (thread.status === "dormant") report.push(`Woke ${thread.title}`);
      thread.status = "active";
      thread.lastTouched = timeStamp(event.at);
      touchedAt.set(thread.slug, event.at);
    }
    dirty.add(thread.slug);
    if (event.knowledge) {
      const replaced = addKnowledge(thread, event);
      if (replaced) report.push(`Marked an old line as replaced in ${thread.title}`);
      const linked = linkRelated(thread, event.knowledge.text, threads);
      if (linked) {
        dirty.add(linked.slug);
        report.push(`Linked ${thread.title} and ${linked.title}`);
      }
    }
  }

  for (const thread of threads.values()) {
    if (syncActivities(thread, input.jobs, input.items)) dirty.add(thread.slug);
    if (thread.status === "active" && now - parseStamp(thread.lastTouched) > DORMANT_AFTER) {
      thread.status = "dormant";
      dirty.add(thread.slug);
      report.push(`${thread.title} has gone quiet`);
    }
  }

  const events = input.events.map((e) => (e.filed ? e : { ...e, filed: true }));
  for (const slug of dirty) {
    const thread = threads.get(slug);
    if (!thread) continue;
    thread.brief = writeBrief(thread, events, input.since);
    files[threadPath(slug)] = renderThread(thread);
  }
  for (const thread of threads.values()) {
    // News already heard comes out of a brief, and the rest of that brief stays as it is.
    if (dirty.has(thread.slug) || !thread.brief.changed || newsFor(thread, events, input.since)) continue;
    delete thread.brief.changed;
    files[threadPath(thread.slug)] = renderThread(thread);
  }
  files["index.md"] = writeIndex([...threads.values()], indexOrder(files["index.md"] ?? ""), touchedAt);

  const touched = Object.keys(files).filter((p) => p !== "index.md" && files[p] !== input.files[p] && !p.startsWith("events/"));
  return { files, events, touched, report };
}

function appendToLog(files: Files, event: SeatEvent) {
  const path = `events/${dateStamp(event.at).slice(0, 7)}.jsonl`;
  const line = JSON.stringify({
    id: event.id,
    time: timeStamp(event.at),
    kind: event.kind,
    text: event.text,
    source: event.source,
    ...(event.thread ? { thread: event.thread } : {}),
  });
  files[path] = `${files[path] ?? ""}${line}\n`;
}

function addPreference(files: Files, event: SeatEvent) {
  if (!event.knowledge) return;
  const line = `- ${endWithStop(event.knowledge.text)} (${event.source}, ${dateStamp(event.at)})`;
  const me = files["me.md"] ?? "# About you\n";
  if (!me.includes(line)) files["me.md"] = `${me.trimEnd()}\n${line}\n`;
}

function newThread(slug: string, title: string, event: SeatEvent): ThreadNote {
  return {
    slug,
    title,
    description: endWithStop(title),
    tags: ["memory", "thread"],
    status: "active",
    lastTouched: timeStamp(event.at),
    related: [],
    intent: endWithStop(event.text),
    brief: {},
    knowledge: [],
    activities: [],
  };
}

function addKnowledge(thread: ThreadNote, event: SeatEvent): boolean {
  const k = event.knowledge;
  if (!k) return false;
  const text = endWithStop(sentenceCase(k.text));
  if (thread.knowledge.some((old) => !old.superseded && old.kind === k.kind && old.text === text)) return false;
  const line: KnowledgeLine = {
    kind: k.kind,
    text,
    source: event.source,
    date: dateStamp(event.at),
    confidence: k.confidence,
  };
  let replaced = false;
  if (k.replaces) {
    const old = closest(thread, text);
    if (old) {
      old.superseded = { date: line.date, why: text };
      replaced = true;
    }
  }
  // A decision that uses the words of an open question answers it.
  if (k.kind === "decision") {
    const asked = subjectTokens(text);
    for (const q of thread.knowledge) {
      if (q.kind !== "question" || q.superseded) continue;
      const shared = subjectTokens(q.text).filter((t) => asked.includes(t));
      if (shared.length >= 2) q.superseded = { date: line.date, why: `Answered. ${text}` };
    }
  }
  thread.knowledge.push(line);
  return replaced;
}

/** The live decision, assumption, or idea that shares the most words with the new line. */
function closest(thread: ThreadNote, text: string): KnowledgeLine | null {
  const tokens = subjectTokens(text);
  const titleWords = new Set(subjectTokens(thread.title));
  let best: KnowledgeLine | null = null;
  let top = 0;
  for (const line of thread.knowledge) {
    if (line.superseded || !["decision", "assumption", "hypothesis"].includes(line.kind)) continue;
    // The thread's own subject appears everywhere, so it says nothing about which line is meant.
    const shared = subjectTokens(line.text).filter((t) => tokens.includes(t) && !titleWords.has(t)).length;
    if (shared > 0 && shared >= top) {
      best = line;
      top = shared;
    }
  }
  return best;
}

function linkRelated(thread: ThreadNote, text: string, threads: Map<string, ThreadNote>): ThreadNote | null {
  const others = [...threads.values()].filter(
    (t) => t.slug !== thread.slug && t.status !== "merged" && !thread.related.includes(t.slug),
  );
  const best = matchThreads(text, others)[0];
  if (!best || best.score < 2) return null;
  const other = threads.get(best.slug);
  if (!other) return null;
  thread.related.push(other.slug);
  if (!other.related.includes(thread.slug)) other.related.push(thread.slug);
  return other;
}

function syncActivities(thread: ThreadNote, jobs: Job[], items: Item[]): boolean {
  const before = JSON.stringify(thread.activities);
  const upsert = (next: Activity) => {
    const i = thread.activities.findIndex((a) => a.text === next.text && a.status !== "source" && a.status !== "artifact");
    if (i >= 0) thread.activities[i] = next;
    else thread.activities.push(next);
  };
  for (const item of items) {
    if (item.thread !== thread.slug || item.kind !== "proposal") continue;
    const text = `${AGENT_NAMES[item.agent]}: ${trimStop(item.request ?? item.ask)}`;
    if (item.resolvedAt === undefined) upsert({ status: "blocked", text, waiting: item.ask });
    else if (item.resolution !== "yes") upsert({ status: "stopped", text });
  }
  for (const job of jobs) {
    if (job.thread !== thread.slug) continue;
    const text = `${AGENT_NAMES[job.agent]}: ${trimStop(job.title)}`;
    const open = items.find((i) => i.jobId === job.id && i.kind === "question" && i.resolvedAt === undefined);
    if (open) upsert({ status: "blocked", text, waiting: open.ask });
    else upsert({ status: job.status === "done" || job.status === "blocked" ? "done" : "working", text });
  }
  return JSON.stringify(thread.activities) !== before;
}

const trimStop = (text: string) => text.trim().replace(/[.?!]+$/, "");

function newsFor(thread: ThreadNote, events: SeatEvent[], since: number): SeatEvent | undefined {
  return events.filter((e) => e.thread === thread.slug && e.kind === "agent" && e.level >= 3 && e.at > since).at(-1);
}

export function writeBrief(thread: ThreadNote, events: SeatEvent[], since: number): Brief {
  const live = thread.knowledge.filter((k) => !k.superseded);
  const latest = (...kinds: KnowledgeLine["kind"][]) => live.filter((k) => kinds.includes(k.kind)).at(-1)?.text;
  const open = latest("question");
  const busy = thread.activities.filter((a) => a.status === "working" || a.status === "blocked");
  const blocked = busy.find((a) => a.waiting);
  return {
    reached: latest("fact", "observation", "interpretation", "hypothesis") ?? latest("decision"),
    settled: latest("decision"),
    assumed: latest("assumption"),
    open,
    delegated: busy.length
      ? busy.map((a) => `${a.text}${a.waiting ? " (waiting on you)" : " (working)"}`).join("; ")
      : undefined,
    changed: newsFor(thread, events, since)?.text,
    next: blocked ? `Answer the ${blocked.text.split(":")[0]}.` : open ? `Settle this: ${open}` : undefined,
  };
}

function writeIndex(threads: ThreadNote[], order: string[], touchedAt: Map<string, number>): string {
  const place = (t: ThreadNote) => {
    const i = order.indexOf(t.slug);
    return i < 0 ? -1 : i;
  };
  const sorted = threads
    .filter((t) => t.status !== "merged")
    .sort(
      (a, b) =>
        parseStamp(b.lastTouched) - parseStamp(a.lastTouched) ||
        // Notes hold minutes. Within one minute, this run's events say which came last.
        (touchedAt.get(b.slug) ?? 0) - (touchedAt.get(a.slug) ?? 0) ||
        place(a) - place(b),
    );
  const row = (t: ThreadNote) => `- [[${t.slug}]] ${endWithStop(t.description)}`;
  const active = sorted.filter((t) => t.status === "active").map(row);
  const dormant = sorted.filter((t) => t.status === "dormant").map(row);
  return [
    "---",
    "title: What matters right now",
    "notice:",
    "---",
    "",
    "## Active",
    ...active,
    "",
    "## Dormant",
    ...dormant,
    "",
  ].join("\n");
}


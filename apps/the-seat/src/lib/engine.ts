import { fileEvents, AGENT_NAMES, writeBrief } from "./librarian";
import { parseThread, readThreads, renderThread } from "./notes";
import { findPlaybook, playbookById, reviseResult, STEP_MS } from "./playbooks";
import { rankAttention, scoreItem } from "./attention";
import { buildResume } from "./resume";
import { pickChoice, route } from "./router";
import { endWithStop, sentenceCase } from "./text";
import type { InHand, Item, Job, SeatEvent, SeatState } from "./types";

export const LIBRARIAN_DELAY = 2_600;
export const LIBRARIAN_EVERY = 30 * 60_000;
export const WATCHDOG_EVERY = 5 * 60_000;
export const MAX_SAID = 400;

export type Action =
  | { type: "say"; text: string }
  | { type: "answer"; id: string; answer: "yes" | "no" | number }
  | { type: "redirect"; id: string; note: string }
  | { type: "seen"; id: string }
  | { type: "take"; what: InHand }
  | { type: "resume" }
  | { type: "correct"; path: string; text: string }
  | { type: "tick" };

/** Pure. The same state, action, and time always give the same next state. */
export function step(prev: SeatState, action: Action, now: number): SeatState {
  if (action.type === "tick") return tick(prev, now);
  const s: SeatState = { ...prev };
  switch (action.type) {
    case "say":
      return say(s, action.text, now);
    case "answer": {
      const item = open(s, action.id);
      if (!item) return prev;
      const { answer: given } = action;
      s.heard = { text: given === "yes" ? "Yes" : given === "no" ? "Not now" : (item.choices?.[given]?.label ?? ""), at: now };
      return answer(s, item, given, now);
    }
    case "redirect": {
      const item = open(s, action.id);
      return item && item.kind !== "proposal" ? redirect(s, item, clean(action.note), now) : prev;
    }
    case "seen": {
      const item = open(s, action.id);
      if (!item || item.kind !== "result") return prev;
      resolve(s, item, "seen", now);
      s.inHand = null;
      return s;
    }
    case "take":
      s.inHand = action.what;
      return s;
    case "resume":
      return resume(s, now);
    case "correct": {
      // The event log is a record of what happened, so it stays as written.
      if (action.path.startsWith("events/") || !(action.path in s.files)) return prev;
      s.files = { ...s.files, [action.path]: action.text };
      if (action.path.startsWith("threads/")) {
        const slug = action.path.slice("threads/".length, -3);
        const before = parseThread(slug, prev.files[action.path]);
        const after = parseThread(slug, action.text);
        // A corrected line of knowledge updates the brief. A corrected brief is left alone.
        if (JSON.stringify(before.knowledge) !== JSON.stringify(after.knowledge) && JSON.stringify(before.brief) === JSON.stringify(after.brief)) {
          after.brief = writeBrief(after, s.events, s.lastResumeAt);
          s.files[action.path] = renderThread(after);
        }
      }
      return s;
    }
  }
}

export function clean(text: string): string {
  return text.replace(/\s+/g, " ").replace(/~~/g, "").trim().slice(0, MAX_SAID);
}

const nextId = (s: SeatState, prefix: string) => `${prefix}${++s.seq}`;

function log(s: SeatState, event: Omit<SeatEvent, "id" | "filed">) {
  s.events = [...s.events, { ...event, id: nextId(s, "e"), filed: false }];
  s.librarian = { ...s.librarian, dueAt: Math.min(s.librarian.dueAt, event.at + LIBRARIAN_DELAY) };
}

const open = (s: SeatState, id: string) => s.items.find((i) => i.id === id && i.resolvedAt === undefined);

function resolve(s: SeatState, item: Item, resolution: string, now: number) {
  s.items = s.items.map((i) => (i.id === item.id ? { ...i, resolvedAt: now, resolution } : i));
}

function itemInHand(s: SeatState): Item | undefined {
  return s.inHand?.kind === "item" ? open(s, s.inHand.id) : undefined;
}

export function threadInHand(s: SeatState): string | undefined {
  const h = s.inHand;
  if (h?.kind === "thread") return h.slug;
  if (h?.kind === "item") return s.items.find((i) => i.id === h.id)?.thread;
  if (h?.kind === "job") return s.jobs.find((j) => j.id === h.id)?.thread;
  return undefined;
}

function say(s: SeatState, raw: string, now: number): SeatState {
  const text = clean(raw);
  if (!text) return s;
  s.heard = { text, at: now };
  const item = itemInHand(s);

  if (item?.choices && item.choices.length > 1) {
    const i = pickChoice(text, item.choices);
    if (i >= 0) return answer(s, item, i, now);
  }

  const r = route(text, {
    threads: readThreads(s.files),
    inHandThread: threadInHand(s) ?? s.goal.thread,
    pending: !!item && item.kind !== "result",
    canRedirect: !!item && item.kind !== "proposal",
  });

  switch (r.act) {
    case "resume":
      return resume(s, now);
    case "next": {
      const top = rankAttention(s.items, now)[0];
      if (!top) {
        s.reply = { text: "Nothing needs you right now.", at: now };
        return s;
      }
      s.inHand = { kind: "item", id: top.item.id };
      s.reply = { text: top.item.ask || "This is finished. It's in front of you.", note: r.why, at: now };
      return s;
    }
    case "yes":
      return item ? answer(s, item, "yes", now) : s;
    case "no":
      return item ? answer(s, item, "no", now) : s;
    case "redirect":
      return item ? redirect(s, item, r.note, now) : s;
    case "show":
      s.inHand = { kind: "thread", slug: r.thread };
      s.reply = { text: "It's in front of you.", note: r.why, at: now };
      return s;
    case "chat":
      log(s, { at: now, kind: "said", text, source: "you", level: 1 });
      s.reply = { text: r.why.startsWith("Nothing is waiting") ? "Nothing here is waiting for an answer." : "I'm listening.", note: r.why, at: now };
      return s;
    case "note":
      log(s, {
        at: now,
        kind: "said",
        text,
        source: "you",
        level: 2,
        thread: r.thread,
        ...(r.isNew ? { newTitle: r.title } : {}),
        knowledge: {
          kind: r.kind,
          text: thought(text),
          confidence: r.kind === "decision" || r.kind === "preference" ? "high" : "low",
          replaces: r.replaces,
        },
      });
      s.inHand = { kind: "thread", slug: r.thread };
      s.goal = { text: sentenceCase(text), thread: r.thread };
      // The essay asks for silence here: keep it, and do not announce it.
      s.reply = { text: "", note: `Kept. ${r.why}`, at: now };
      return s;
    case "work": {
      const playbook = findPlaybook(r.agent, text, r.thread);
      log(s, {
        at: now,
        kind: "said",
        text,
        source: "you",
        level: 2,
        thread: r.thread,
        ...(r.isNew ? { newTitle: r.title } : {}),
      });
      const ask = `${playbook.propose} OK?`;
      const proposal: Item = {
        id: nextId(s, "i"),
        kind: "proposal",
        agent: r.agent,
        thread: r.thread,
        threadTitle: r.title,
        ask,
        effect: "starts",
        createdAt: now,
        playbook: playbook.id,
        request: playbook.id.startsWith("generic-") ? r.request : playbook.title,
      };
      s.items = [...s.items, proposal];
      s.inHand = { kind: "item", id: proposal.id };
      s.goal = { text: sentenceCase(text), thread: r.thread };
      s.reply = { text: ask, note: r.why, at: now };
      return s;
    }
  }
}

/** Drops "I've been thinking that" and similar, so the note holds the thought itself. */
function thought(text: string): string {
  const out = text.replace(
    /^(so |well |ok |okay )?(i['’]?ve been thinking( about it)?( that)?|i think( that)?|i changed my mind[,.]?|i['’]?ve decided( to| that)?|i noticed( that)?|let['’]?s)[,\s]+/i,
    "",
  );
  return sentenceCase(out || text);
}

function answer(s: SeatState, item: Item, given: "yes" | "no" | number, now: number): SeatState {
  if (item.kind === "result") return s;
  if (given === "no") {
    resolve(s, item, "no", now);
    log(s, {
      at: now,
      kind: "said",
      text: item.kind === "proposal" ? `Not now: ${item.request ?? item.ask}` : `Left as it is: ${item.result?.title ?? item.ask}`,
      source: "you",
      level: 2,
      thread: item.thread,
    });
    s.inHand = null;
    s.reply = { text: item.kind === "proposal" ? "OK. Nothing has started." : "OK. I'll leave it as it is.", at: now };
    return s;
  }
  if (item.kind === "proposal") {
    resolve(s, item, "yes", now);
    const job = startJob(s, item, now);
    s.inHand = { kind: "job", id: job.id };
    s.reply = {
      text: job.status === "queued" ? `The ${AGENT_NAMES[item.agent]} will start this next.` : `The ${AGENT_NAMES[item.agent]} has started.`,
      at: now,
    };
    return s;
  }
  const choices = item.choices ?? [];
  if (given === "yes" && choices.length > 1) {
    s.reply = { text: "Which one?", at: now };
    return s;
  }
  const choice = choices[given === "yes" ? 0 : given];
  if (!choice) return s;
  resolve(s, item, choice.label, now);
  log(s, {
    at: now,
    kind: "said",
    text: `Decided: ${endWithStop(choice.decision)}`,
    source: "you",
    level: 2,
    thread: item.thread,
    knowledge: { kind: "decision", text: choice.decision, confidence: "high" },
  });
  log(s, { at: now, kind: "agent", text: choice.outcome, source: AGENT_NAMES[item.agent], level: 3, thread: item.thread });
  s.jobs = s.jobs.map((j) => (j.id === item.jobId ? { ...j, status: "done" } : j));
  s.inHand = { kind: "thread", slug: item.thread };
  s.reply = { text: choice.reply, at: now };
  return s;
}

function startJob(s: SeatState, item: Item, now: number, note?: string): Job {
  const playbook = playbookById(item.playbook ?? "", item.agent, item.request ?? item.ask);
  const busy = s.jobs.some((j) => j.agent === item.agent && j.status === "working");
  const job: Job = {
    id: nextId(s, "j"),
    agent: item.agent,
    thread: item.thread,
    threadTitle: item.threadTitle,
    title: note ? `${playbook.title} (${note.toLowerCase()})` : playbook.title,
    playbook: playbook.id,
    request: item.request ?? playbook.title,
    steps: playbook.steps,
    stepMs: STEP_MS,
    status: busy ? "queued" : "working",
    startedAt: now,
    ...(note ? { redirect: note } : {}),
  };
  s.jobs = [...s.jobs, job];
  log(s, {
    at: now,
    kind: "agent",
    text: `The ${AGENT_NAMES[item.agent]} took a job: ${endWithStop(job.title)}`,
    source: "Coordinator",
    level: 1,
    thread: item.thread,
  });
  return job;
}

function redirect(s: SeatState, item: Item, note: string, now: number): SeatState {
  if (!note) return s;
  resolve(s, item, `redirected: ${note}`, now);
  s.jobs = s.jobs.map((j) => (j.id === item.jobId ? { ...j, status: "done" } : j));
  const job = startJob(s, item, now, note);
  s.inHand = { kind: "job", id: job.id };
  s.heard = { text: sentenceCase(note), at: now };
  s.reply = { text: `The ${AGENT_NAMES[item.agent]} is on it again.`, at: now };
  return s;
}

function runLibrarian(s: SeatState, now: number) {
  const filed = fileEvents({ files: s.files, events: s.events, jobs: s.jobs, items: s.items, now, since: s.lastResumeAt });
  s.files = filed.files;
  s.events = filed.events;
  s.librarian = {
    dueAt: now + LIBRARIAN_EVERY,
    lastRunAt: now,
    lastFiled: filed.touched.length || filed.report.length ? [...filed.report, ...filed.touched] : s.librarian.lastFiled,
  };
}

function resume(s: SeatState, now: number): SeatState {
  runLibrarian(s, now);
  s.resume = buildResume(s.files);
  s.inHand = { kind: "resume" };
  s.heard = { text: "Where were we?", at: now };
  s.reply = { text: s.resume.spoken, at: now };
  s.lastResumeAt = now;
  return s;
}

function tick(prev: SeatState, now: number): SeatState {
  const s = { ...prev };
  let changed = false;
  // A finished job can free a worker for a queued one, which may also be over by now.
  for (let guard = 0; guard < 200; guard++) {
    const due = s.jobs
      .filter((j) => j.status === "working" && j.startedAt + j.steps.length * j.stepMs <= now)
      .sort((a, b) => a.startedAt + a.steps.length * a.stepMs - (b.startedAt + b.steps.length * b.stepMs))[0];
    if (!due) break;
    finishJob(s, due, due.startedAt + due.steps.length * due.stepMs);
    changed = true;
  }
  if (now >= s.librarian.dueAt) {
    runLibrarian(s, now);
    changed = true;
  }
  if (now >= s.watchdog.dueAt) {
    s.watchdog = { dueAt: now + WATCHDOG_EVERY, lastRunAt: now };
    changed = true;
  }
  return changed ? s : prev;
}

function finishJob(s: SeatState, job: Job, at: number) {
  const playbook = playbookById(job.playbook, job.agent, job.request);
  const result = job.redirect ? reviseResult(playbook, job.redirect) : playbook.result;
  const item: Item = {
    id: nextId(s, "i"),
    kind: playbook.ask ? "question" : "result",
    agent: job.agent,
    thread: job.thread,
    threadTitle: job.threadTitle,
    ask: playbook.ask?.text ?? "",
    ...(playbook.ask ? { effect: playbook.ask.effect, choices: playbook.ask.choices } : {}),
    createdAt: at,
    result,
    redirects: playbook.redirects,
    playbook: playbook.id,
    request: job.request,
    jobId: job.id,
  };
  s.items = [...s.items, item];
  const next = s.jobs.find((j) => j.agent === job.agent && j.status === "queued");
  s.jobs = s.jobs.map((j) => {
    if (j.id === job.id) return { ...j, status: playbook.ask ? "blocked" : "done", finishedAt: at };
    if (j.id === next?.id) return { ...j, status: "working", startedAt: at };
    return j;
  });
  log(s, {
    at,
    kind: "agent",
    text: `${endWithStop(result.title)}${playbook.ask ? ` ${playbook.ask.text}` : ""}`,
    source: AGENT_NAMES[job.agent],
    level: scoreItem(item, at).level,
    thread: job.thread,
    ...(playbook.learned && !job.redirect && !result.standIn
      ? { knowledge: { ...playbook.learned, confidence: "medium" as const } }
      : {}),
  });
  if (s.inHand?.kind === "job" && s.inHand.id === job.id) {
    s.inHand = { kind: "item", id: item.id };
    s.reply = { text: item.ask ? `The ${AGENT_NAMES[job.agent]} is done. ${item.ask}` : `The ${AGENT_NAMES[job.agent]} is done. It's in front of you.`, at };
  }
}

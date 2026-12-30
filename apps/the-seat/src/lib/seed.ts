import { fileEvents } from "./librarian";
import { renderThread, threadPath } from "./notes";
import { PLAYBOOKS } from "./playbooks";
import { LIBRARIAN_EVERY, WATCHDOG_EVERY } from "./engine";
import { dateStamp, timeStamp } from "./text";
import type { Files, Item, Job, KnowledgeLine, SeatEvent, SeatState, ThreadNote } from "./types";

export const STATE_VERSION = 1;

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

/** An invented day. Every person, price, and time in it is example data. */
export function seedState(now: number): SeatState {
  const day = (n: number) => dateStamp(now - n * DAY);
  const know = (
    kind: KnowledgeLine["kind"],
    text: string,
    days: number,
    confidence: KnowledgeLine["confidence"],
    extra: Partial<KnowledgeLine> = {},
  ): KnowledgeLine => ({ kind, text, source: "session", date: day(days), confidence, ...extra });

  const thread = (t: Partial<ThreadNote> & Pick<ThreadNote, "slug" | "title" | "description" | "intent" | "knowledge">, touched: number): ThreadNote => ({
    tags: ["memory", "thread"],
    status: "active",
    lastTouched: timeStamp(touched),
    related: [],
    brief: {},
    activities: [],
    ...t,
  });

  const notes: ThreadNote[] = [
    thread(
      {
        slug: "slow-tools-essay",
        title: "Slow tools essay",
        description: "An essay on tools that wait until you need them.",
        tags: ["memory", "thread", "writing"],
        intent: "Work out why some tools feel calm, and write it down for people who make software.",
        knowledge: [
          know("hypothesis", "A calm tool waits until you pick it up.", 6, "low"),
          know("assumption", "The essay is about phones.", 6, "medium", {
            superseded: { date: day(4), why: "It is about every tool a person picks up." },
          }),
          know("fact", "Weiser and Brown wrote about calm technology in 1995.", 5, "high", { source: "[[calm-technology]]" }),
          know("decision", "Write for people who make software.", 4, "high"),
          know("question", "Does a slow tool have to be a simple one?", 1, "medium"),
        ],
        activities: [{ status: "source", text: "[[calm-technology]]" }],
      },
      now - 5 * HOUR,
    ),
    thread(
      {
        slug: "garden-studio",
        title: "Garden studio",
        description: "Turning the shed into a place to work all year.",
        tags: ["memory", "thread", "home"],
        intent: "Decide whether the shed can become a place to work all year.",
        knowledge: [
          know("hypothesis", "A new building would be cheaper.", 12, "low", {
            superseded: { date: day(9), why: "The frame turned out to be sound." },
          }),
          know("observation", "The frame is dry and straight.", 9, "high"),
          know("decision", "Keep the frame and line the inside.", 3, "high"),
          know("assumption", "One small heater is enough for winter.", 3, "low"),
          know("question", "What does it cost to insulate the walls and roof?", 2, "medium"),
        ],
      },
      now - 26 * HOUR,
    ),
    thread(
      {
        slug: "bread-timer",
        title: "Bread timer",
        description: "A quiet kitchen timer for slow dough, on one small web page.",
        tags: ["memory", "thread", "software"],
        intent: "Make a timer that suits slow dough and a sleeping house.",
        knowledge: [
          know("decision", "One screen and no accounts.", 8, "high"),
          know("observation", "The alarm repeats until someone stops it, and it woke the house.", 2, "high"),
          know("question", "How loud should the ring be?", 2, "medium"),
        ],
      },
      now - 7 * HOUR,
    ),
    thread(
      {
        slug: "lisbon-in-march",
        title: "Lisbon in March",
        description: "Four days away with Ana.",
        tags: ["memory", "thread", "travel"],
        intent: "Get four easy days in Lisbon on the calendar.",
        knowledge: [
          know("decision", "Travel Thursday to Sunday.", 5, "high"),
          know("assumption", "Ana can leave work early that week.", 5, "medium"),
          know("question", "Morning or evening flight?", 1, "medium"),
        ],
      },
      now - 8 * HOUR,
    ),
    thread(
      {
        slug: "cello-practice",
        title: "Cello practice",
        description: "Getting back to the cello after a long gap.",
        intent: "Find a way to play often enough to enjoy it.",
        knowledge: [
          know("hypothesis", "Ten minutes a day beats an hour on Sunday.", 24, "low"),
          know("question", "Is it worth finding a teacher?", 23, "medium"),
        ],
      },
      now - 23 * DAY,
    ),
  ];

  const files: Files = {
    "index.md": "",
    "me.md": [
      "# About you",
      "",
      "Example data. The Seat writes this as it learns.",
      "",
      `- Likes short drafts with one idea in each. (session, ${day(6)})`,
      `- Keeps mornings clear for thinking. (session, ${day(4)})`,
      "",
    ].join("\n"),
    "sources/calm-technology.md": [
      "---",
      "title: Designing Calm Technology",
      "description: Mark Weiser and John Seely Brown, Xerox PARC, 1995",
      "type: source",
      `read: ${day(5)}`,
      "url: https://calmtech.com/papers/designing-calm-technology",
      "---",
      "",
      "## Summary",
      "Technology can sit at the edge of your attention, and move to the center only when it is needed.",
      "",
      "## Used in",
      "- [[slow-tools-essay]]",
      "",
    ].join("\n"),
  };
  for (const n of notes) files[threadPath(n.slug)] = renderThread(n);

  const openings = PLAYBOOKS.find((p) => p.id === "openings")!;
  const flights = PLAYBOOKS.find((p) => p.id === "flights")!;
  const smallScreen = PLAYBOOKS.find((p) => p.id === "small-screen")!;

  const job = (id: string, p: typeof openings, threadTitle: string, startedAt: number, status: Job["status"], stepMs: number): Job => ({
    id,
    agent: p.agent,
    thread: p.thread!,
    threadTitle,
    title: p.title,
    playbook: p.id,
    request: p.title,
    steps: p.steps,
    stepMs,
    status,
    startedAt,
    ...(status === "blocked" ? { finishedAt: startedAt + p.steps.length * stepMs } : {}),
  });

  const jobs: Job[] = [
    job("j1", flights, "Lisbon in March", now - 7.6 * HOUR, "blocked", 2 * MIN),
    job("j2", openings, "Slow tools essay", now - 2.4 * HOUR, "blocked", 3 * MIN),
    job("j3", smallScreen, "Bread timer", now - 5_000, "working", 9_000),
  ];

  const question = (id: string, j: Job, p: typeof openings, dueAt?: number): Item => ({
    id,
    kind: "question",
    agent: p.agent,
    thread: j.thread,
    threadTitle: j.threadTitle,
    ask: p.ask!.text,
    effect: p.ask!.effect,
    choices: p.ask!.choices,
    createdAt: j.finishedAt!,
    ...(dueAt ? { dueAt } : {}),
    result: p.result,
    redirects: p.redirects,
    playbook: p.id,
    request: p.title,
    jobId: j.id,
  });
  const items: Item[] = [question("i1", jobs[0], flights, now + 5 * HOUR), question("i2", jobs[1], openings)];

  let n = 0;
  const event = (at: number, e: Omit<SeatEvent, "id" | "at" | "filed">): SeatEvent => ({ id: `e${++n}`, at, filed: false, ...e });
  const events: SeatEvent[] = [
    event(now - 26 * HOUR, { kind: "said", text: "The studio only works if it is warm in January.", source: "you", level: 2, thread: "garden-studio" }),
    event(now - 7.7 * HOUR, { kind: "said", text: "Find a flight to Lisbon for the Thursday.", source: "you", level: 2, thread: "lisbon-in-march" }),
    event(now - 7.5 * HOUR, { kind: "agent", text: "Two flights on the Thursday. Which flight should I book?", source: "Scheduler", level: 4, thread: "lisbon-in-march" }),
    event(now - 6.1 * HOUR, { kind: "machine", text: "node-2 restarted and came back by itself.", source: "Watchdog", level: 1 }),
    event(now - 3.2 * HOUR, { kind: "agent", text: "Read the note on calm technology again for the essay.", source: "Researcher", level: 2, thread: "slow-tools-essay" }),
    event(now - 2.5 * HOUR, { kind: "said", text: "Draft two openings for the slow tools essay.", source: "you", level: 2, thread: "slow-tools-essay" }),
    event(now - 2.2 * HOUR, { kind: "agent", text: "Two openings for the essay. Which one should the essay open with?", source: "Writer", level: 3, thread: "slow-tools-essay" }),
    event(now - 5_000, { kind: "agent", text: "The Builder took a job: Check the timer on a small screen.", source: "Coordinator", level: 1, thread: "bread-timer" }),
  ];

  const since = now - 9 * HOUR;
  const filed = fileEvents({ files, events, jobs, items, now, since });

  return {
    version: STATE_VERSION,
    seq: 100,
    files: filed.files,
    events: filed.events,
    items,
    jobs,
    inHand: { kind: "item", id: "i2" },
    goal: { text: "Choose an opening for the slow tools essay", thread: "slow-tools-essay" },
    heard: null,
    reply: null,
    resume: null,
    lastResumeAt: since,
    librarian: { dueAt: now + LIBRARIAN_EVERY - 4 * MIN, lastRunAt: now - 4 * MIN, lastFiled: ["threads/slow-tools-essay.md"] },
    watchdog: { dueAt: now + WATCHDOG_EVERY - 2 * MIN, lastRunAt: now - 2 * MIN },
  };
}

export type AgentId =
  | "researcher"
  | "writer"
  | "builder"
  | "scheduler"
  | "coordinator"
  | "librarian"
  | "watchdog";

export type WorkerId = "researcher" | "writer" | "builder" | "scheduler";

/** The eight kinds of knowledge named in the essay. */
export const KNOWLEDGE_KINDS = [
  "fact",
  "observation",
  "assumption",
  "hypothesis",
  "interpretation",
  "preference",
  "decision",
  "question",
] as const;
export type KnowledgeKind = (typeof KNOWLEDGE_KINDS)[number];

export type Confidence = "low" | "medium" | "high";

export interface KnowledgeLine {
  kind: KnowledgeKind;
  text: string;
  source: string;
  date: string;
  confidence: Confidence;
  /** Set when a later line replaced this one. The line itself is never removed. */
  superseded?: { date: string; why: string };
}

export type ActivityStatus = "working" | "blocked" | "done" | "stopped" | "source" | "artifact";

export interface Activity {
  status: ActivityStatus;
  text: string;
  /** What the agent needs an answer to, when it is blocked. */
  waiting?: string;
}

export interface Brief {
  reached?: string;
  settled?: string;
  assumed?: string;
  open?: string;
  delegated?: string;
  changed?: string;
  next?: string;
}

export interface ThreadNote {
  slug: string;
  title: string;
  description: string;
  tags: string[];
  status: "active" | "dormant" | "merged";
  /** Local time, "YYYY-MM-DD HH:mm". */
  lastTouched: string;
  related: string[];
  intent: string;
  brief: Brief;
  knowledge: KnowledgeLine[];
  activities: Activity[];
}

/** 1 worth keeping, 2 worth understanding, 3 worth telling, 4 worth interrupting. */
export type Level = 1 | 2 | 3 | 4;

export interface SeatEvent {
  id: string;
  at: number;
  kind: "said" | "agent" | "filed" | "machine";
  text: string;
  source: string;
  level: Level;
  thread?: string;
  /** Carried by the first event of a line of thought that has no note yet. */
  newTitle?: string;
  knowledge?: { kind: KnowledgeKind; text: string; confidence: Confidence; replaces?: boolean };
  filed: boolean;
}

export interface Table {
  head: string[];
  rows: string[][];
}

export interface Result {
  title: string;
  lines: string[];
  table?: Table;
  passages?: { label: string; text: string }[];
  /** True when the request was free-form, so the result only shows the shape of an answer. */
  standIn?: boolean;
}

export type Effect = "starts" | "spends" | "sends" | "publishes" | "chooses";

export interface Choice {
  label: string;
  /** Filed as a decision when picked. */
  decision: string;
  /** What the Seat says back. */
  reply: string;
  /** The line added to the log when the agent has acted on it. */
  outcome: string;
}

export interface Item {
  id: string;
  kind: "proposal" | "question" | "result";
  agent: WorkerId;
  thread: string;
  threadTitle: string;
  ask: string;
  effect?: Effect;
  createdAt: number;
  dueAt?: number;
  result?: Result;
  choices?: Choice[];
  redirects?: string[];
  playbook?: string;
  request?: string;
  jobId?: string;
  resolvedAt?: number;
  resolution?: string;
}

export interface Job {
  id: string;
  agent: WorkerId;
  thread: string;
  threadTitle: string;
  title: string;
  playbook: string;
  request: string;
  redirect?: string;
  steps: string[];
  stepMs: number;
  status: "queued" | "working" | "blocked" | "done";
  startedAt: number;
  finishedAt?: number;
}

export interface Resume {
  spoken: string;
  threads: { slug: string; title: string; reached?: string; open?: string; dormant: boolean }[];
  decisions: { slug: string; title: string; text: string; date: string }[];
  waiting: { slug: string; title: string; agent: string; ask: string }[];
  changed: { slug: string; title: string; text: string }[];
  readFrom: string[];
}

export type InHand =
  | { kind: "item"; id: string }
  | { kind: "job"; id: string }
  | { kind: "thread"; slug: string }
  | { kind: "resume" }
  | null;

export type Files = Record<string, string>;

export interface SeatState {
  version: number;
  seq: number;
  files: Files;
  events: SeatEvent[];
  items: Item[];
  jobs: Job[];
  inHand: InHand;
  goal: { text: string; thread?: string };
  heard: { text: string; at: number } | null;
  /** `text` is spoken. `note` is shown quietly and never spoken. */
  reply: { text: string; note?: string; at: number } | null;
  resume: Resume | null;
  lastResumeAt: number;
  librarian: { dueAt: number; lastRunAt: number; lastFiled: string[] };
  watchdog: { dueAt: number; lastRunAt: number };
}

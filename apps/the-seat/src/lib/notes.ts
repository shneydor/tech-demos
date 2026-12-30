import type { Activity, Brief, Files, KnowledgeKind, KnowledgeLine, ThreadNote } from "./types";
import { KNOWLEDGE_KINDS } from "./types";

const BRIEF_KEYS: (keyof Brief)[] = [
  "reached",
  "settled",
  "assumed",
  "open",
  "delegated",
  "changed",
  "next",
];

const WAITING = " Waiting on you: ";

const oneLine = (text: string) => text.replace(/\s+/g, " ").trim();
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

export function renderKnowledge(k: KnowledgeLine): string {
  const text = oneLine(k.text);
  if (k.superseded) {
    return `- ~~[${k.kind}] ${text}~~ (${k.source}, ${k.date}, ${k.confidence}) Superseded ${k.superseded.date}: ${oneLine(k.superseded.why)}`;
  }
  return `- [${k.kind}] ${text} (${k.source}, ${k.date}, ${k.confidence})`;
}

export function parseKnowledge(line: string): KnowledgeLine | null {
  const old = /^- ~~\[(\w+)\] (.*?)~~(?: \(([^()]*)\))?(?: Superseded (\S+?): (.*))?$/.exec(line);
  const live = old ? null : /^- \[(\w+)\] (.*?)(?: \(([^()]*)\))?$/.exec(line);
  const m = old ?? live;
  if (!m || !KNOWLEDGE_KINDS.includes(m[1] as KnowledgeKind)) return null;
  const meta = (m[3] ?? "").split(",").map((s) => s.trim());
  const confidence = meta[2] === "low" || meta[2] === "high" ? meta[2] : "medium";
  return {
    kind: m[1] as KnowledgeKind,
    text: m[2],
    source: meta[0] || "session",
    date: meta[1] || "",
    confidence,
    ...(old ? { superseded: { date: old[4] ?? "", why: old[5] ?? "" } } : {}),
  };
}

export function renderActivity(a: Activity): string {
  const text = oneLine(a.text);
  return `- [${a.status}] ${text}${a.waiting ? `.${WAITING}${oneLine(a.waiting)}` : ""}`;
}

export function parseActivity(line: string): Activity | null {
  const m = /^- \[(working|blocked|done|stopped|source|artifact)\] (.*)$/.exec(line);
  if (!m) return null;
  const at = m[2].indexOf(`.${WAITING}`);
  const status = m[1] as Activity["status"];
  if (at < 0) return { status, text: m[2] };
  return { status, text: m[2].slice(0, at), waiting: m[2].slice(at + WAITING.length + 1) };
}

export function renderThread(t: ThreadNote): string {
  const brief = BRIEF_KEYS.filter((k) => t.brief[k]).map((k) => `- ${cap(k)}: ${oneLine(t.brief[k] ?? "")}`);
  return [
    "---",
    `title: ${oneLine(t.title)}`,
    `description: ${oneLine(t.description)}`,
    `tags: [${t.tags.join(", ")}]`,
    `status: ${t.status}`,
    `last_touched: ${t.lastTouched}`,
    `related: [${t.related.map((r) => `"[[${r}]]"`).join(", ")}]`,
    "---",
    "",
    "## Intent",
    oneLine(t.intent),
    "",
    "## Where it stands",
    ...brief,
    "",
    "## Knowledge",
    ...t.knowledge.map(renderKnowledge),
    "",
    "## Sources, artifacts, agents, and activities",
    ...t.activities.map(renderActivity),
    "",
  ].join("\n");
}

/** Forgiving on purpose: a person may have edited the file by hand. */
export function parseThread(slug: string, source: string): ThreadNote {
  const note: ThreadNote = {
    slug,
    title: slug.replaceAll("-", " "),
    description: "",
    tags: [],
    status: "active",
    lastTouched: "",
    related: [],
    intent: "",
    brief: {},
    knowledge: [],
    activities: [],
  };
  const lines = source.replace(/\r/g, "").split("\n");
  let body = 0;
  if (lines[0]?.trim() === "---") {
    const end = lines.findIndex((l, i) => i > 0 && l.trim() === "---");
    if (end > 0) {
      body = end + 1;
      for (const line of lines.slice(1, end)) {
        const colon = line.indexOf(":");
        if (colon < 0) continue;
        const key = line.slice(0, colon).trim();
        const value = line.slice(colon + 1).trim();
        if (key === "title" && value) note.title = value;
        if (key === "description") note.description = value;
        if (key === "tags") note.tags = value.replace(/^\[|\]$/g, "").split(",").map((s) => s.trim()).filter(Boolean);
        if (key === "status" && (value === "dormant" || value === "merged")) note.status = value;
        if (key === "last_touched") note.lastTouched = value;
        if (key === "related") note.related = [...value.matchAll(/\[\[([^\]]+)\]\]/g)].map((m) => m[1]);
      }
    }
  }
  let section = "";
  const intent: string[] = [];
  for (const raw of lines.slice(body)) {
    const line = raw.trimEnd();
    if (line.startsWith("## ")) {
      section = line.slice(3).toLowerCase();
      continue;
    }
    if (!line.trim()) continue;
    if (section === "intent") intent.push(line.trim());
    else if (section === "where it stands") {
      const m = /^- (\w+): (.*)$/.exec(line);
      const key = m?.[1].toLowerCase() as keyof Brief | undefined;
      if (m && key && BRIEF_KEYS.includes(key)) note.brief[key] = m[2];
    } else if (section === "knowledge") {
      const k = parseKnowledge(line);
      if (k) note.knowledge.push(k);
    } else if (section.startsWith("sources")) {
      const a = parseActivity(line);
      if (a) note.activities.push(a);
    }
  }
  note.intent = intent.join(" ");
  return note;
}

export const threadPath = (slug: string) => `threads/${slug}.md`;

export function readThreads(files: Files): ThreadNote[] {
  const order = indexOrder(files["index.md"] ?? "");
  const rank = (slug: string) => {
    const i = order.indexOf(slug);
    return i < 0 ? order.length : i;
  };
  return Object.keys(files)
    .filter((p) => p.startsWith("threads/") && p.endsWith(".md"))
    .map((p) => parseThread(p.slice(8, -3), files[p]))
    .filter((t) => t.status !== "merged")
    .sort((a, b) => rank(a.slug) - rank(b.slug));
}

export function indexOrder(index: string): string[] {
  return [...index.matchAll(/^- \[\[([^\]]+)\]\]/gm)].map((m) => m[1]);
}

export function links(source: string): string[] {
  return [...new Set([...source.matchAll(/\[\[([^\]]+)\]\]/g)].map((m) => m[1]))];
}

/** Resolves a wikilink by note name, the way the folders are laid out. */
export function resolveLink(files: Files, name: string): string | null {
  for (const path of [name, `${name}.md`, `threads/${name}.md`, `sources/${name}.md`]) {
    if (path in files) return path;
  }
  return null;
}

export function backlinks(files: Files, path: string): string[] {
  return Object.keys(files).filter(
    (other) => other !== path && links(files[other]).some((name) => resolveLink(files, name) === path),
  );
}

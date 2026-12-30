import type { Choice, KnowledgeKind, ThreadNote, WorkerId } from "./types";
import { sentenceCase, slugify, subjectTokens, words } from "./text";

export interface RouteContext {
  threads: ThreadNote[];
  /** The line of thought on the near view, used when someone says "it" or "that". */
  inHandThread?: string;
  /** A proposal or a question is waiting for an answer. */
  pending: boolean;
  /** The item in hand can be sent back with a note. */
  canRedirect: boolean;
}

export type Route =
  | { act: "resume" | "next" | "yes" | "no" | "chat"; why: string }
  | { act: "redirect"; note: string; why: string }
  | { act: "show"; thread: string; title: string; why: string }
  | {
      act: "work";
      agent: WorkerId;
      thread: string;
      title: string;
      isNew: boolean;
      request: string;
      why: string;
    }
  | {
      act: "note";
      kind: KnowledgeKind;
      replaces: boolean;
      thread: string;
      title: string;
      isNew: boolean;
      why: string;
    };

const RESUME = /\b(where (were|was|are) (we|i)|catch me up|what did i miss|pick up where)\b/;
const NEXT = /\b(what (needs|is waiting|s waiting)|whats (waiting|next)|what is next|anything (waiting|for me)|needs me)\b/;
const SHOW = /^(show me|show|bring up|open|pull up|go back to|back to|lets go back to)\b/;
const HARD_YES = /^(yes|yeah|yep|yup)\b/;
const SOFT_YES = /^(ok|okay|sure|do it|go ahead|go for it|please do|ship it|send it|sounds good|thats fine|approved?|fine)\b/;
const NO = /^(no|nope|nah|not now|not yet|dont|skip|leave it|cancel|never mind|nevermind|stop|wait)\b/;
const REDIRECT = /^(make (it|that|them)|try|rather|shorter|longer|cheaper|warmer|simpler|change (it|that)|do it again|redo|less|more|instead)\b/;
const LEAD_IN =
  /^(ok|okay|hey|so|um|uh|well|now|please|then|and|also|can you|could you|would you|will you|i need you to|i want you to|id like you to|i want to|i need to|help me|lets)\s+/;
const DELEGATE = /^(?:ask|have|get|tell) (?:the )?(researcher|writer|builder|scheduler)(?: to)?\s+/;
const CHANGED_MIND = /\b(changed my mind|actually|instead|no longer|scrap|forget the|rather than)\b/;

const VERBS: [WorkerId, RegExp][] = [
  ["scheduler", /^(book|schedule|reschedule|find (?:a |me a )?(?:free |good )?(?:time|slot|day|morning|afternoon|evening|date|week)|plan a (?:visit|call|meeting|trip)|set up a (?:call|meeting|visit)|remind me(?: to| about)?|hold)\b/],
  ["researcher", /^(find out|find|look up|look into|look for|research|investigate|compare|check (?:if|whether|what|how)|dig into|read up on|how much|what does|what do|whats the best|what is the best|who makes|learn about)\b/],
  ["writer", /^(draft|write|rewrite|plan|summari[sz]e|outline|edit|proofread|make (?:a|me a) (?:list|plan|summary|outline|note))\b/],
  ["builder", /^(build|code|prototype|implement|ship|deploy|debug)\b/],
  ["builder", /^(make|fix|add|change|remove|update|set up)\b/],
];
const WEAK_BUILD = /^(make|fix|add|change|remove|update|set up)\b/;
const SOFTWARE = /\b(app|page|site|website|code|button|script|timer|test|tests|screen|bug|form|dashboard|software)\b/;

/** Lowercase, no apostrophes, single spaces. Keeps commas and stops so clauses can be split. */
function plain(text: string): string {
  return text
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/[^\p{L}\p{N},.;?!\- ]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function stripLeadIns(text: string): string {
  let out = text;
  for (let i = 0; i < 6; i++) {
    const next = out.replace(LEAD_IN, "");
    if (next === out) break;
    out = next;
  }
  return out;
}

function findWork(text: string): { agent: WorkerId; clause: string; rest: string; weak: boolean; lets: boolean } | null {
  for (const raw of text.split(/[,.;?!]+| and then | and (?=find|book|draft|write|build|compare|schedule|look)/)) {
    const clause = raw.trim();
    const stripped = stripLeadIns(clause);
    const named = DELEGATE.exec(stripped);
    const task = named ? stripped.slice(named[0].length) : stripped;
    for (const [agent, verb] of VERBS) {
      const m = verb.exec(task);
      if (!m) continue;
      return {
        agent: named ? (named[1] as WorkerId) : agent,
        clause: task,
        rest: task.slice(m[0].length).trim(),
        weak: !named && WEAK_BUILD.test(task) && agent === "builder",
        lets: /^(ok |okay |so |well )*lets /.test(clause),
      };
    }
    if (named) return { agent: named[1] as WorkerId, clause: task, rest: task, weak: false, lets: false };
  }
  return null;
}

export interface Match {
  slug: string;
  title: string;
  score: number;
  hits: string[];
}

/** Title words count most, then the description and tags, the intent, and what is known. */
export function matchThreads(text: string, threads: ThreadNote[]): Match[] {
  const tokens = subjectTokens(text);
  return threads
    .map((t) => {
      const layers: [Set<string>, number][] = [
        [new Set(subjectTokens(t.title)), 3],
        [new Set(subjectTokens(`${t.description} ${t.tags.join(" ")}`)), 2],
        [new Set(subjectTokens(t.intent)), 1.5],
        [new Set(subjectTokens(t.knowledge.map((k) => k.text).join(" "))), 1],
      ];
      let score = 0;
      const hits: string[] = [];
      for (const token of tokens) {
        const layer = layers.find(([set]) => set.has(token));
        if (!layer) continue;
        score += layer[1];
        hits.push(token);
      }
      return { slug: t.slug, title: t.title, score, hits };
    })
    .filter((m) => m.score > 0)
    .sort((a, b) => b.score - a.score);
}

const isStrong = (m: Match | undefined): m is Match => !!m && (m.score >= 3 || (m.hits.length >= 2 && m.score >= 2.5));

function titleFrom(original: string, rest: string): string {
  // Take the same words from the original so names keep their capitals.
  const originals = original.replace(/[^\p{L}\p{N}'’\- ]+/gu, " ").split(/\s+/).filter(Boolean);
  const wanted = words(rest);
  const flat = originals.map((w) => words(w).join(""));
  const start = flat.findIndex((_, i) => wanted.slice(0, 3).every((w, k) => flat[i + k] === w));
  const picked = start >= 0 ? originals.slice(start, start + wanted.length) : wanted;
  while (picked.length > 1 && /^(a|an|the|about|on|for|of|to|some|that|my|me|if|whether|out|up)$/i.test(picked[0])) picked.shift();
  let kept = picked.slice(0, 7);
  while (kept.length > 1 && /^(a|an|the|about|on|for|of|to|and|or|in|with|at|please|is|are)$/i.test(kept[kept.length - 1])) {
    kept = kept.slice(0, -1);
  }
  return sentenceCase(kept.join(" "));
}

function place(text: string, rest: string, original: string, ctx: RouteContext) {
  const best = matchThreads(text, ctx.threads)[0];
  if (isStrong(best)) {
    return {
      thread: best.slug,
      title: best.title,
      isNew: false,
      why: `Heard ${listOf(best.hits.slice(0, 3).map((h) => `“${wordFor(h, original)}”`))}, so this belongs with ${best.title}.`,
    };
  }
  const current = ctx.threads.find((t) => t.slug === ctx.inHandThread);
  if (current && /\b(it|that|this|them|those|these)\b/.test(text) && subjectTokens(rest).length <= 2) {
    return {
      thread: current.slug,
      title: current.title,
      isNew: false,
      why: `Nothing was named, so this stays with ${current.title}.`,
    };
  }
  const title = titleFrom(original, rest);
  return { thread: slugify(title), title, isNew: true, why: `Nothing on record matches, so this starts a new line of thought: ${title}.` };
}

const listOf = (parts: string[]) => (parts.length > 1 ? `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}` : parts[0]);

function wordFor(token: string, original: string): string {
  return words(original).find((w) => subjectTokens(w)[0] === token) ?? token;
}

function knowledgeKind(text: string): KnowledgeKind {
  if (/^(i |we )?(ve |have )?(decided|chose|am going with|will go with)\b|^(ive decided|im going with|lets|well go with|go with|i changed my mind|the decision)\b/.test(text)) return "decision";
  if (CHANGED_MIND.test(text)) return "decision";
  if (/\bi (really |always |usually )?(prefer|like|love|hate|dislike)\b/.test(text)) return "preference";
  if (/\?$|^(should|could|is|are|does|do|why|how|what|when|who|which|i wonder|what if)\b|\bi wonder\b/.test(text)) return "question";
  if (/\b(i noticed|i saw|i heard|it turns out|turns out)\b/.test(text)) return "observation";
  if (/\b(assume|assuming|presumably)\b/.test(text)) return "assumption";
  // A passing idea is a hypothesis. It becomes a fact only with evidence.
  return "hypothesis";
}

export function route(original: string, ctx: RouteContext): Route {
  const text = plain(original);
  const bare = text.replace(/[,.;?!]+/g, " ").replace(/\s+/g, " ").trim();
  if (!bare) return { act: "chat", why: "Nothing was said." };
  if (RESUME.test(bare)) return { act: "resume", why: "Reads the notes back." };
  if (NEXT.test(bare) && words(bare).length <= 7) return { act: "next", why: "Asks what is waiting." };

  if (SHOW.test(bare)) {
    const best = matchThreads(bare.replace(SHOW, ""), ctx.threads)[0];
    if (best && best.score >= 2) {
      return { act: "show", thread: best.slug, title: best.title, why: `Brings ${best.title} into hand.` };
    }
  }

  const afterAnswer = bare.replace(/^(yes|yeah|yep|yup|no|nope|nah|ok|okay)\s+(but\s+)?/, "");
  if (ctx.canRedirect && REDIRECT.test(afterAnswer)) {
    return { act: "redirect", note: afterAnswer, why: "Changes what is in hand." };
  }

  const work = findWork(text);
  const count = words(bare).length;
  if (ctx.pending) {
    if (HARD_YES.test(bare)) return { act: "yes", why: "A clear yes." };
    if (SOFT_YES.test(bare) && count <= 5 && (!work || /^(ship|send) it/.test(bare))) return { act: "yes", why: "A clear yes." };
    if (NO.test(bare) && count <= 5) return { act: "no", why: "A clear no." };
  } else if (count <= 3 && (HARD_YES.test(bare) || SOFT_YES.test(bare) || NO.test(bare))) {
    return { act: "chat", why: "Nothing is waiting for an answer." };
  }

  if (work) {
    const spot = place(text, work.rest, original, ctx);
    const known = ctx.threads.find((t) => t.slug === spot.thread);
    const isSoftware = SOFTWARE.test(text) || !!known?.tags.includes("software");
    // "Let's add a window" is a decision. "Add a button" is work for the Builder.
    const isDecision = work.weak && work.lets && !isSoftware;
    if (!isDecision && (subjectTokens(work.rest).length > 0 || !spot.isNew)) {
      return { act: "work", agent: work.agent, request: sentenceCase(work.clause), ...spot };
    }
  }

  const kind = knowledgeKind(bare === text ? text : text.replace(/[,.;]+/g, " "));
  const subject = stripLeadIns(bare)
    .replace(/^(ive|i have|i|we) (been )?(thinking|decided|noticed|wonder|wondering|think|heard|saw|changed my mind)( about| that| if| whether| on)?\s*/, "")
    .replace(/^(im |i am )?(thinking|wondering)( about)?( whether| if)?( to)?\s+/, "")
    .replace(/^(that|about)\s+/, "");
  const tokens = subjectTokens(subject);
  const spot = place(text, subject, original, ctx);
  if (tokens.length === 0 || (spot.isNew && (tokens.length < 2 || count < 4))) {
    return { act: "chat", why: "Small talk. It is logged and belongs nowhere." };
  }
  return { act: "note", kind, replaces: CHANGED_MIND.test(bare), ...spot };
}

const ORDINALS: RegExp[] = [
  /\b(first|one|a|1)\b/,
  /\b(second|two|b|2)\b/,
  /\b(third|three|c|3)\b/,
];

/** Which of the offered choices was named, if any. */
export function pickChoice(original: string, choices: Choice[]): number {
  const said = words(original);
  if (said.length > 10 || NO.test(said.join(" "))) return -1;
  const scores = choices.map((c) => {
    const label = words(c.label).filter((w) => w.length > 1);
    return label.filter((w) => said.includes(w)).length;
  });
  const top = Math.max(...scores);
  if (top > 0 && scores.filter((s) => s === top).length === 1) return scores.indexOf(top);
  if (said.length > 6) return -1;
  // "A" is also an article, so letters and numbers only count in a short answer.
  const short = said.filter((w) => !["the", "option", "opening", "go", "with", "use", "please", "yes"].includes(w)).join(" ");
  if (!/^(first|second|third|one|two|three|a|b|c|1|2|3)( one)?$/.test(short)) return -1;
  const i = ORDINALS.findIndex((r) => r.test(short.replace(/ one$/, "")));
  return i < choices.length ? i : -1;
}

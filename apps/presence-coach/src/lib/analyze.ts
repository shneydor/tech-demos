import { countWords, findAll, normalize, splitSentences, type Sentence, type Span } from "./text";

export type CheckId =
  | "straight"
  | "point"
  | "structure"
  | "number"
  | "endings"
  | "fillers"
  | "pace"
  | "quiet";

export type Status = "pass" | "fix" | "skip";

export interface AnswerInput {
  text: string;
  /** Seconds from the start of the clock to the last word. */
  durationSec?: number;
  /** Gaps between words, in seconds, when speech timing exists. */
  pauses?: number[];
}

export interface CheckResult {
  id: CheckId;
  status: Status;
  /** A few characters for the progress grid. */
  value: string;
  evidence: string;
  tip: string;
}

export type MarkKind = "filler" | "hedge" | "evasion" | "ending" | "number" | "concrete";

export interface Mark extends Span {
  kind: MarkKind;
}

export interface StructureStep {
  label: "What?" | "So what?" | "Now what?";
  at: number;
}

export interface Analysis {
  words: number;
  wpm: number | null;
  passed: number;
  scored: number;
  checks: CheckResult[];
  marks: Mark[];
  steps: StructureStep[];
}

export interface CheckMeta {
  id: CheckId;
  label: string;
  question: string;
  lesson: number;
  /** What part of the rule is this demo's own setting. */
  rule: string;
}

export const MIN_WORDS = 8;
export const PACE = { min: 110, max: 170 };
export const PAUSE_SEC = 1.5;
const MAX_FILLERS_PER_100 = 2;
const MAX_FIRST_SENTENCE = 30;
const MAX_SENTENCE = 35;

/** Ordered by what to fix first. */
export const CHECKS: CheckMeta[] = [
  {
    id: "straight",
    label: "Straight answer",
    question: "Do you answer it, without dodging or stacking hedges?",
    lesson: 9,
    rule: "Looks for dodges such as \"no comment\" and for more than two hedges. Both word lists are this demo's own.",
  },
  {
    id: "point",
    label: "Point first",
    question: "Does your main point come before the reasons?",
    lesson: 4,
    rule: "Looks for a wind-up opener, a first sentence over 30 words, or a \"the point is\" that turns up late. It can't tell whether the point is a good one.",
  },
  {
    id: "structure",
    label: "What, so what, now what",
    question: "Do you say what it is, why it matters and what happens next?",
    lesson: 8,
    rule: "Looks for cue words such as \"that means\" and \"I'll\", in order.",
  },
  {
    id: "number",
    label: "Number you can picture",
    question: "Is your biggest number turned into something concrete?",
    lesson: 5,
    rule: "Looks for a comparison within one sentence of a big number.",
  },
  {
    id: "endings",
    label: "Clear endings",
    question: "Do your sentences stop at the period?",
    lesson: 6,
    rule: "At least 4 in 5 sentences must end cleanly, including the last. Over 35 words counts as a run-on. Both limits are this demo's own.",
  },
  {
    id: "fillers",
    label: "Filler words",
    question: "How often do um, like and you know creep in?",
    lesson: 6,
    rule: "Passes at 2 or fewer per 100 words. The article gives no filler limit; this one is the demo's own.",
  },
  {
    id: "pace",
    label: "Pace",
    question: "Are you rushing to fill the silence?",
    lesson: 6,
    rule: `Passes from ${PACE.min} to ${PACE.max} words per minute. The article gives no target pace; this band is the demo's own.`,
  },
  {
    id: "quiet",
    label: "Quiet seconds",
    question: "Do you leave a pause for the point to land?",
    lesson: 6,
    rule: `Counts gaps of ${PAUSE_SEC} seconds or more between words as they reach the page, so it is approximate.`,
  },
];

// ---------------------------------------------------------------- fillers

const ALWAYS_FILLER = /\b(?:u+m+|u+h+|uhm+|er+m+|basically)\b/gi;
const LIKE = /\blike\b/gi;
const YOU_KNOW = /\byou know\b/gi;
const SORT_OF = /\b(?:sort|kind) of\b/gi;

const LIKE_AFTER =
  /(?:^|\s)(?:was|is|were|are|am|be|been|it's|that's|and|but|so|just|really|had|the|a|um+|uh+|basically|there's)\s+$/i;
const LIKE_BEFORE_COMPARISON =
  /^\s+(?:a|an|the|this|that|these|those|me|him|her|it|us|them|you|what|how|when|to|my|our|your|losing|having|being)\b/i;

function isFillerLike(before: string, after: string): boolean {
  if (/^,/.test(after)) return true;
  if (LIKE_AFTER.test(before)) return !LIKE_BEFORE_COMPARISON.test(after);
  if (/(?:^|[.!?…\n]\s*)$/.test(before)) {
    return /^\s+(?:i|we|it|they|you)\b(?!\s+(?:said|mentioned|say))/i.test(after);
  }
  return false;
}

function isFillerYouKnow(before: string, after: string): boolean {
  if (/\b(?:do|did|if|as|let|when|don't|didn't|would|should|how|what|once|before)\s+$/i.test(before)) return false;
  return !/^\s+(?:what|how|why|who|where|when|that|the|your|our|this|about|if|which|me|us)\b/i.test(after);
}

function isFillerSortOf(before: string): boolean {
  return !/\b(?:a|the|this|that|some|what|which|any|every|same|one|other|different|certain|right|new)\s+$/i.test(before);
}

export function findFillers(raw: string): Span[] {
  const text = normalize(raw);
  const keep = (pattern: RegExp, test: (before: string, after: string) => boolean) =>
    findAll(text, pattern).filter((s) => test(text.slice(0, s.start), text.slice(s.end)));
  return [
    ...findAll(text, ALWAYS_FILLER),
    ...keep(LIKE, isFillerLike),
    ...keep(YOU_KNOW, isFillerYouKnow),
    ...keep(SORT_OF, isFillerSortOf),
  ].sort((a, b) => a.start - b.start);
}

// ---------------------------------------------------------------- pace

export function wordsPerMinute(words: number, durationSec: number | undefined): number | null {
  if (durationSec === undefined || !Number.isFinite(durationSec) || durationSec < 5) return null;
  return Math.round((words / durationSec) * 60);
}

// ---------------------------------------------------------------- endings

const TAG_QUESTION = /\b(?:right|you know|okay|ok|yeah|no|does that make sense|make sense|if that makes sense)\?+["')]*$/i;
const TRAILING_WORDS =
  /\b(?:so|and|but|or|because|or something|or whatever|and stuff|and so on|i guess|i suppose|sort of|kind of|you know)[.,…\-–—\s]*$/i;
const COMPLETE_SO = /\b(?:think|thought|do|does|did|doing|done|hope|say|said|even|or|if|ever|not) so[.\s]*$/i;

export type Ending = "clear" | "trailing" | "tag" | "run-on";

export function classifyEnding(sentence: Sentence): Ending {
  if (TAG_QUESTION.test(sentence.text)) return "tag";
  if (/(?:\.{2,}|…|[-–—])["')]*$/.test(sentence.text)) return "trailing";
  if (!sentence.stop.includes("?") && TRAILING_WORDS.test(sentence.text) && !COMPLETE_SO.test(sentence.text)) {
    return "trailing";
  }
  if (countWords(sentence.text) > MAX_SENTENCE) return "run-on";
  return "clear";
}

function lastWordsSpan(sentence: Sentence): Span {
  const tail = /\S+(?:\s+\S+)?$/.exec(sentence.text);
  return { start: sentence.start + (tail?.index ?? 0), end: sentence.end };
}

// ---------------------------------------------------------------- straight answer

const HARD_DODGE =
  /\b(?:no comment|next question|not at liberty|it is what it is|mistakes were made|(?:let's|let us) not get into|not going to get into|(?:i'd|i would) rather not|decline to (?:answer|comment))\b/gi;
const CANNOT_SHARE =
  /\b(?:can't|cannot|can not|not able to|unable to) (?:really )?(?:comment|say|share|discuss|get into|talk about|speak to)\b/gi;
const GIVES_REASON = /\b(?:because|since|until|the reason)\b/i;
const HEDGES =
  /\b(?:maybe|perhaps|possibly|probably|hopefully|i guess|i think(?! so)|i suppose|i feel like|might|we'll see|it depends|more or less|to some extent)\b/gi;

export function findEvasions(raw: string): Span[] {
  const text = normalize(raw);
  const sentences = splitSentences(text);
  const unexplained = findAll(text, CANNOT_SHARE).filter((span) => {
    const i = sentences.findIndex((s) => span.start >= s.start && span.start < s.end);
    const nearby = `${sentences[i]?.text ?? ""} ${sentences[i + 1]?.text ?? ""}`;
    return !GIVES_REASON.test(nearby);
  });
  return [...findAll(text, HARD_DODGE), ...unexplained].sort((a, b) => a.start - b.start);
}

export function findHedges(raw: string): Span[] {
  return findAll(raw, HEDGES);
}

// ---------------------------------------------------------------- point first

const LEADING_NOISE = /^(?:(?:u+m+|u+h+|so|well|okay|ok|like|basically|yeah|look|you know|i mean)\b[\s,.…]*)+/i;
const WIND_UPS = [
  /^(?:(?:that's|it's|this is|that is)\s+)?(?:such\s+)?(?:an?\s+)?(?:really\s+|very\s+)?(?:great|good|fair|interesting|tough|excellent) question\b/i,
  /^thank(?:s| you)\b/i,
  /^let me (?:start|begin|give|take|step|walk|explain|back|set|just)\b/i,
  /^before (?:i|we)\b/i,
  /^to (?:understand|give you|start|begin|answer that|be fair)\b/i,
  /^(?:if|when) (?:you|we) look back\b/i,
  /^it(?:'s| is| was) (?:complicated|complex|a long story|hard to say)\b/i,
  /^there(?:'s| is| are| was| were) (?:a lot|lots|many|so many|several|a number|a few|a bunch)\b/i,
  /^first(?:,| of all| off)/i,
  /^i (?:just )?(?:want|wanted|would like) to (?:start|begin|say|thank|give)\b/i,
  /^as (?:you|we) (?:all )?know\b/i,
  /^(?:for (?:some )?|some |a (?:little|bit of) |just for )(?:context|background)\b/i,
  /^where do i\b/i,
];
const LATE_POINT =
  /\b(?:the (?:point|short answer|bottom line|real reason|main thing|truth|answer) is|bottom line|long story short|what i'm (?:trying to say|saying) is|at the end of the day|in short)\b/i;

function openerOf(sentence: Sentence): string {
  return sentence.text.replace(LEADING_NOISE, "");
}

function isWindUp(sentence: Sentence): boolean {
  const opener = openerOf(sentence);
  return WIND_UPS.some((pattern) => pattern.test(opener));
}

function quote(text: string, max = 80): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return `"${clean}"`;
  return `"${clean.slice(0, clean.lastIndexOf(" ", max)).replace(/[.,;:…\s]+$/, "")}…"`;
}

function checkPoint(sentences: Sentence[]): CheckResult {
  const base = { id: "point" as const };
  const first = sentences[0];
  const lateIndex = sentences.findIndex((s, i) => i > 0 && LATE_POINT.test(s.text));
  if (isWindUp(first)) {
    return {
      ...base,
      status: "fix",
      value: "Wind-up",
      evidence: `You open with a wind-up: ${quote(first.text)}`,
      tip: "Cut the opener. Start with the one thing you want them to get.",
    };
  }
  if (lateIndex > 0) {
    return {
      ...base,
      status: "fix",
      value: `Sentence ${lateIndex + 1}`,
      evidence: `Your point shows up in sentence ${lateIndex + 1}: ${quote(sentences[lateIndex].text)}`,
      tip: `Move sentence ${lateIndex + 1} to the front, then give the reasons.`,
    };
  }
  const length = countWords(openerOf(first));
  if (length > MAX_FIRST_SENTENCE) {
    return {
      ...base,
      status: "fix",
      value: `${length} words`,
      evidence: `Your first sentence runs ${length} words before it stops.`,
      tip: "Make your first sentence short enough to say in one breath.",
    };
  }
  if (length < 3) {
    return {
      ...base,
      status: "fix",
      value: "Too short",
      evidence: `Your first sentence is only ${quote(first.text)}`,
      tip: "Put your whole point in the first sentence.",
    };
  }
  return {
    ...base,
    status: "pass",
    value: "First",
    evidence: `No wind-up. You open with ${quote(first.text)}`,
    tip: "Make sure that line is the one thing you want them to repeat.",
  };
}

// ---------------------------------------------------------------- structure

const SO_WHAT =
  /(?:(?<=[.!?…;,]\s+|\n)so (?!(?:i'll|we'll|i will|we will|what|far|much|many|that's why)\b)[a-z]|\b(?:(?:that|which|this|it) means|(?:this|that|it) matters|why (?:this|that|it) matters|as a result|the impact|because of (?:that|this)|therefore|the cost (?:is|to)|(?:that|this|which) (?:puts|leaves|costs|gives|buys|frees|delays))\b)/gi;
const NOW_WHAT =
  /\b(?:(?:i'll|we'll|i will|we will)(?! (?:see|not|never|miss|lose|have to see)\b)|(?:i'm|i am|we're|we are) going to|next steps?|from now on|the plan is to|by (?:tomorrow|tonight|monday|tuesday|wednesday|thursday|friday|saturday|sunday|the end of|end of|next|january|february|march|april|may|june|july|august|september|october|november|december)|starting (?:monday|today|tomorrow|next|this)|(?:tomorrow|next week|next month))\b/gi;

export interface Structure {
  what: number | null;
  soWhat: number | null;
  nowWhat: number | null;
  inOrder: boolean;
}

export function detectStructure(raw: string): Structure {
  const text = normalize(raw);
  const sentences = splitSentences(text);
  const soCues = findAll(text, SO_WHAT);
  const nowCues = findAll(text, NOW_WHAT);
  const evasions = findEvasions(text);

  const whatSentence = sentences.find((s) => {
    const opensWithCue = [...soCues, ...nowCues].some((c) => c.start - s.start < 2 && c.start >= s.start);
    const dodges = evasions.some((e) => e.start >= s.start && e.start < s.end);
    return !opensWithCue && !dodges && !isWindUp(s) && !s.stop.includes("?") && countWords(openerOf(s)) >= 3;
  });
  const what = whatSentence?.start ?? null;

  const so = soCues.find((c) => what === null || c.start > what) ?? null;
  const separate = (from: number, to: number) => /[.!?…;,\n]|\band\b/i.test(text.slice(from, to));
  const nowAfterSo = so && nowCues.find((c) => c.start > so.end && separate(so.end, c.start));
  const now = nowAfterSo ?? nowCues[0] ?? null;

  return {
    what,
    soWhat: so?.start ?? null,
    nowWhat: now?.start ?? null,
    inOrder: what !== null && so !== null && Boolean(nowAfterSo),
  };
}

function checkStructure(s: Structure): CheckResult {
  const found = [s.what, s.soWhat, s.nowWhat].filter((x) => x !== null).length;
  const base = { id: "structure" as const, value: `${found} of 3` };
  if (s.inOrder) {
    return {
      ...base,
      status: "pass",
      evidence: "All three parts are there, in order.",
      tip: "Put a name and a date on the \"now what\" if you haven't.",
    };
  }
  const missing = [
    s.what === null && "what it is",
    s.soWhat === null && "why it matters",
    s.nowWhat === null && "what happens next",
  ].filter((x): x is string => Boolean(x));
  if (missing.length === 0) {
    return {
      ...base,
      status: "fix",
      value: "Order",
      evidence: "All three parts are there, but the next step comes before why it matters.",
      tip: "Say why it matters first, then what happens next.",
    };
  }
  const tip =
    s.what === null
      ? "Open with one plain sentence that says what happened."
      : s.soWhat === null
        ? "Add a \"That means…\" sentence for the people listening."
        : "End with \"I'll…\", a name and a date.";
  return { ...base, status: "fix", evidence: `Not found: ${missing.join(", ")}.`, tip };
}

// ---------------------------------------------------------------- numbers

const UNITS: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17,
  eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60,
  seventy: 70, eighty: 80, ninety: 90,
};
const SCALES: Record<string, number> = {
  hundred: 100, thousand: 1e3, k: 1e3, million: 1e6, m: 1e6, billion: 1e9, bn: 1e9, b: 1e9, trillion: 1e12,
};
const UNIT_WORDS = Object.keys(UNITS).join("|");
const SCALE_WORDS = "hundred|thousand|million|billion|trillion";
const DIGITS = new RegExp(
  `(?<![\\p{L}\\p{N}.,])([$€£])?(\\d[\\d,]*(?:\\.\\d+)?)(?:(k|m|bn|b)\\b|\\s(${SCALE_WORDS})\\b)?(\\s?%|\\s(?:percent|per cent)\\b)?(?![\\p{L}\\p{N}])`,
  "giu",
);
const SPELLED = new RegExp(
  `\\b(?:${UNIT_WORDS})(?:[\\s-](?:and\\s)?(?:${UNIT_WORDS}|${SCALE_WORDS}))*\\b(\\s(?:percent|per cent)\\b)?`,
  "gi",
);
const TIME_OR_ORDER = /^[\s-]*(?:days?|weeks?|months?|hours?|minutes?|seconds?|quarters?|a\.?m\b|p\.?m\b|o'clock)/i;
const YEARS = /^[\s-]*years?\b/i;

export interface BigNumber extends Span {
  value: number;
  text: string;
  rank: number;
}

function spelledValue(phrase: string): number {
  let total = 0;
  let current = 0;
  for (const word of phrase.toLowerCase().split(/[\s-]+/)) {
    if (word in UNITS) current += UNITS[word];
    else if (word === "hundred") current = Math.max(current, 1) * 100;
    else if (word in SCALES) {
      total += Math.max(current, 1) * SCALES[word];
      current = 0;
    }
  }
  return total + current;
}

export function findBigNumbers(raw: string): BigNumber[] {
  const text = normalize(raw);
  const out: BigNumber[] = [];

  const consider = (span: Span, value: number, currency: boolean, percent: boolean, scaled: boolean) => {
    const after = text.slice(span.end, span.end + 12);
    if (!currency && !percent && TIME_OR_ORDER.test(after)) return;
    const isYear = !currency && !percent && !scaled && Number.isInteger(value) && value >= 1900 && value <= 2100;
    if (isYear && !text.slice(span.start, span.end).includes(",")) return;
    const longTime = YEARS.test(after) && value >= 3;
    if (!currency && !percent && !longTime && value < 20) return;
    const rank = currency ? 3 : value >= 1000 ? 2 : 1;
    out.push({ ...span, value, rank, text: text.slice(span.start, span.end) });
  };

  for (const m of text.matchAll(DIGITS)) {
    const scale = (m[3] ?? m[4])?.toLowerCase();
    const value = Number(m[2].replaceAll(",", "")) * (scale ? SCALES[scale] : 1);
    const span = { start: m.index, end: m.index + m[0].length };
    consider(span, value, Boolean(m[1]), Boolean(m[5]), Boolean(scale));
  }
  for (const m of text.matchAll(SPELLED)) {
    const span = { start: m.index, end: m.index + m[0].length };
    consider(span, spelledValue(m[0]), /^\s(?:dollars|euros|pounds)/i.test(text.slice(span.end)), Boolean(m[1]), true);
  }
  return out.sort((a, b) => a.start - b.start);
}

const CONCRETE =
  /\b(?:(?:that's|that is|it's|it is|which is|this is) (?:about |roughly )?(?:like|the same as|enough)|the same as|enough (?:to|for)|the size of|as (?:big|long|much|many|tall|far) as|picture|imagine|think of (?:it|that|one|a)|(?:one|two|three|\d+) (?:in|out of) (?:every )?(?:\d+|two|three|four|five|six|seven|eight|nine|ten|twelve|twenty)|every (?:single )?(?:day|hour|minute)|(?:when|by the time) (?:your|my|a) (?:child|kid|son|daughter)|per (?:person|customer|day|hour)|a day)\b/gi;

function checkNumber(sentences: Sentence[], numbers: BigNumber[], concrete: Span[]): CheckResult {
  const base = { id: "number" as const };
  if (numbers.length === 0) {
    return {
      ...base,
      status: "skip",
      value: "None",
      evidence: "No big number in this answer, so there is nothing to translate.",
      tip: "If one number carries your point, say it and make it a day, a trip or a person.",
    };
  }
  const biggest = [...numbers].sort((a, b) => b.rank - a.rank || b.value - a.value)[0];
  const sentenceAt = (pos: number) => sentences.findIndex((s) => pos >= s.start && pos < s.end);
  const near = concrete.some((c) =>
    numbers.some((n) => Math.abs(sentenceAt(c.start) - sentenceAt(n.start)) <= 1),
  );
  return near
    ? {
        ...base,
        status: "pass",
        value: biggest.text,
        evidence: `${biggest.text} has something concrete next to it.`,
        tip: "Try the picture first and the number second.",
      }
    : {
        ...base,
        status: "fix",
        value: biggest.text,
        evidence: `${biggest.text} stands alone. Only you can picture it.`,
        tip: "Add \"That's like…\" and name a day, a trip or a person.",
      };
}

// ---------------------------------------------------------------- the whole answer

function plural(n: number, word: string): string {
  return `${n} ${word}${n === 1 ? "" : "s"}`;
}

function tally(text: string, spans: Span[], limit = 3): string {
  const counts = new Map<string, number>();
  for (const s of spans) {
    const word = text.slice(s.start, s.end).toLowerCase();
    counts.set(word, (counts.get(word) ?? 0) + 1);
  }
  return [...counts]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([word, n]) => (n > 1 ? `"${word}" ×${n}` : `"${word}"`))
    .join(", ");
}

/** Pure: the same input always returns the same result. Returns null when there is too little text. */
export function analyze(input: AnswerInput): Analysis | null {
  const text = normalize(input.text);
  const words = countWords(text);
  if (words < MIN_WORDS) return null;

  const sentences = splitSentences(text);
  const fillers = findFillers(text);
  const evasions = findEvasions(text);
  const hedges = findHedges(text);
  const numbers = findBigNumbers(text);
  const concrete = findAll(text, CONCRETE);
  const structure = detectStructure(text);
  const endings = sentences.map((s) => ({ sentence: s, ending: classifyEnding(s) }));
  const unclear = endings.filter((e) => e.ending !== "clear");
  const wpm = wordsPerMinute(words, input.durationSec);

  const hedgeLimit = Math.max(2, Math.floor(words * 0.02));
  const straight: CheckResult = evasions.length
    ? {
        id: "straight",
        status: "fix",
        value: "Dodge",
        evidence: `Reads as a dodge: ${tally(text, evasions)}.`,
        tip: "Answer in two plain sentences. If you can't share it, say why.",
      }
    : hedges.length > hedgeLimit
      ? {
          id: "straight",
          status: "fix",
          value: plural(hedges.length, "hedge"),
          evidence: `${plural(hedges.length, "hedge")}: ${tally(text, hedges)}.`,
          tip: "Keep one hedge for what you truly don't know. Cut the rest.",
        }
      : {
          id: "straight",
          status: "pass",
          value: hedges.length ? plural(hedges.length, "hedge") : "Direct",
          evidence: hedges.length
            ? `No dodging. ${plural(hedges.length, "hedge")}, which is fine.`
            : "No dodging and no hedging found.",
          tip: "Say what you're doing about it too.",
        };

  const lastUnclear = endings[endings.length - 1].ending !== "clear";
  const clearCount = endings.length - unclear.length;
  const worst = unclear[unclear.length - 1];
  const endingsOk = !lastUnclear && clearCount / endings.length >= 0.8;
  const endingTip =
    worst?.ending === "tag"
      ? "Drop the \"right?\" and stop at the period."
      : worst?.ending === "run-on"
        ? "Split the long sentence in two."
        : "Finish the sentence, close your mouth and count to two.";
  const endingCheck: CheckResult = {
    id: "endings",
    status: endingsOk ? "pass" : "fix",
    value: `${clearCount} of ${endings.length}`,
    evidence: worst
      ? `${clearCount} of ${plural(endings.length, "sentence")} end cleanly. This one ${
          worst.ending === "tag" ? "asks for approval" : worst.ending === "run-on" ? "runs on" : "trails off"
        }: "…${text.slice(lastWordsSpan(worst.sentence).start, worst.sentence.end)}"`
      : endings.length === 1
        ? "Your sentence ends cleanly."
        : `All ${endings.length} sentences end cleanly.`,
    tip: endingsOk ? "Now leave two quiet seconds after the last one." : endingTip,
  };

  const fillerRate = (fillers.length / words) * 100;
  const fillersOk = fillers.length <= 1 || fillerRate <= MAX_FILLERS_PER_100;
  const fillerCheck: CheckResult = {
    id: "fillers",
    status: fillersOk ? "pass" : "fix",
    value: String(fillers.length),
    evidence: fillers.length
      ? `${fillers.length} in ${words} words: ${tally(text, fillers)}.`
      : `None in ${words} words.`,
    tip: fillersOk
      ? "If one slips out, keep going."
      : "When you feel one coming, close your mouth instead.",
  };

  const paceCheck: CheckResult =
    wpm === null
      ? {
          id: "pace",
          status: "skip",
          value: "No time",
          evidence: "Pace needs a time of at least 5 seconds.",
          tip: "Record the answer, or enter how many seconds it took to say.",
        }
      : {
          id: "pace",
          status: wpm >= PACE.min && wpm <= PACE.max ? "pass" : "fix",
          value: `${wpm} wpm`,
          evidence: `${wpm} words per minute: ${words} words in ${Math.round(input.durationSec ?? 0)} seconds.`,
          tip:
            wpm > PACE.max
              ? "Slow down by stopping fully at each period."
              : wpm < PACE.min
                ? "Know your first line by heart so you can start without searching."
                : "Hold this pace when the question gets harder.",
        };

  const longPauses = input.pauses?.filter((p) => p >= PAUSE_SEC);
  const quietCheck: CheckResult =
    longPauses === undefined
      ? {
          id: "quiet",
          status: "skip",
          value: "No timing",
          evidence: "Pauses need a spoken answer with a live transcript.",
          tip: "Record it, and count to two after your main point.",
        }
      : longPauses.length > 0
        ? {
            id: "quiet",
            status: "pass",
            value: plural(longPauses.length, "pause"),
            evidence: `About ${plural(longPauses.length, "pause")} of ${PAUSE_SEC} seconds or more. Longest: ${Math.max(...longPauses).toFixed(1)} seconds.`,
            tip: "Put your longest pause right after your main point.",
          }
        : {
            id: "quiet",
            status: "fix",
            value: "0 pauses",
            evidence: `No gap of ${PAUSE_SEC} seconds or more.`,
            tip: "Say your main point, then count to two in your head.",
          };

  const checks = [
    straight,
    checkPoint(sentences),
    checkStructure(structure),
    checkNumber(sentences, numbers, concrete),
    endingCheck,
    fillerCheck,
    paceCheck,
    quietCheck,
  ];

  const kind = (k: MarkKind, spans: Span[]): Mark[] => spans.map(({ start, end }) => ({ start, end, kind: k }));
  const marks = [
    ...kind("evasion", evasions),
    ...kind("filler", fillers),
    ...kind("hedge", hedges),
    ...kind("number", numbers),
    ...kind("concrete", numbers.length ? concrete : []),
    ...kind("ending", unclear.map((e) => lastWordsSpan(e.sentence))),
  ];

  const steps: StructureStep[] = [];
  if (structure.what !== null) steps.push({ label: "What?", at: structure.what });
  if (structure.soWhat !== null) steps.push({ label: "So what?", at: structure.soWhat });
  if (structure.nowWhat !== null) steps.push({ label: "Now what?", at: structure.nowWhat });
  steps.sort((a, b) => a.at - b.at);

  const scored = checks.filter((c) => c.status !== "skip");
  return {
    words,
    wpm,
    passed: scored.filter((c) => c.status === "pass").length,
    scored: scored.length,
    checks,
    marks,
    steps,
  };
}

export function firstFix(analysis: Analysis): CheckResult | null {
  return analysis.checks.find((c) => c.status === "fix") ?? null;
}

export function checkMeta(id: CheckId): CheckMeta {
  const meta = CHECKS.find((c) => c.id === id);
  if (!meta) throw new Error(`Unknown check ${id}`);
  return meta;
}

export interface Span {
  start: number;
  end: number;
}

export interface Sentence extends Span {
  text: string;
  /** Closing punctuation as written, or "" when the sentence just stops. */
  stop: string;
}

/** Straightens curly quotes without changing length, so offsets still line up. */
export function normalize(text: string): string {
  return text.replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"');
}

const WORD = /[$€£]?[\p{L}\p{N}]+(?:['.,][\p{L}\p{N}]+)*%?/gu;

export function wordsOf(text: string): string[] {
  return normalize(text).match(WORD) ?? [];
}

export function countWords(text: string): number {
  return wordsOf(text).length;
}

const ABBREVIATION = /(?:^|[\s(])(?:mr|mrs|ms|dr|prof|vs|approx|e\.g|i\.e|u\.s)$/i;

export function splitSentences(raw: string): Sentence[] {
  const text = normalize(raw);
  const sentences: Sentence[] = [];
  const boundary = /([.!?…]+)["')]*(?=\s|$)|\n+/g;
  let from = 0;

  const push = (to: number, stop: string) => {
    const chunk = text.slice(from, to);
    const lead = chunk.length - chunk.trimStart().length;
    const body = chunk.trim();
    if (countWords(body) > 0) {
      const start = from + lead;
      sentences.push({ start, end: start + body.length, text: body, stop });
    }
    from = to;
  };

  for (const match of text.matchAll(boundary)) {
    const stop = match[1] ?? "";
    if (stop === "." && ABBREVIATION.test(text.slice(from, match.index))) continue;
    push(match.index + match[0].length, stop);
  }
  push(text.length, "");
  return sentences;
}

export function findAll(text: string, pattern: RegExp): Span[] {
  const flags = pattern.flags.includes("g") ? pattern.flags : `${pattern.flags}g`;
  return [...normalize(text).matchAll(new RegExp(pattern.source, flags))].map((m) => ({
    start: m.index,
    end: m.index + m[0].length,
  }));
}

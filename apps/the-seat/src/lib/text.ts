const STOP = new Set(
  (
    "a an and any are as at be been but by can could did do does for from get had has have he her hers him his how i if in into is it its " +
    "just keep let like make me more my need of off on one or our out over please should so some than that the their them then there these " +
    "they thing things this those to too up us was we were what when where which who why will with would you your about think thinking " +
    "thought maybe really want wants wonder know good going go lets im ive id ill dont not no yes ok okay actually now also again new " +
    "find draft write book schedule build fix look compare research idea first next week today tomorrow morning best way whether"
  ).split(" "),
);

function stem(word: string): string {
  if (word.length > 5 && word.endsWith("ation")) return word.slice(0, -5);
  if (word.length > 5 && word.endsWith("ing")) return word.slice(0, -3);
  if (word.length > 4 && word.endsWith("ies")) return `${word.slice(0, -3)}y`;
  if (word.length > 4 && word.endsWith("ed")) return word.slice(0, -2);
  if (word.length > 3 && word.endsWith("s") && !word.endsWith("ss")) return word.slice(0, -1);
  if (word.length > 4 && word.endsWith("e")) return word.slice(0, -1);
  return word;
}

export function words(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[’']/g, "")
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
}

/** Words that carry a subject, lightly stemmed so "insulate" meets "insulation". */
export function subjectTokens(text: string): string[] {
  const out: string[] = [];
  for (const word of words(text)) {
    if (word.length < 3 || STOP.has(word)) continue;
    const token = stem(stem(word));
    if (!STOP.has(token) && !out.includes(token)) out.push(token);
  }
  return out;
}

export function slugify(text: string): string {
  const slug = words(text).slice(0, 8).join("-").slice(0, 60).replace(/-+$/, "");
  return slug || "untitled";
}

export function sentenceCase(text: string): string {
  return text ? text[0].toUpperCase() + text.slice(1) : text;
}

export function endWithStop(text: string): string {
  const trimmed = text.trim();
  return /[.?!]$/.test(trimmed) ? trimmed : `${trimmed}.`;
}

export function clip(text: string, max: number): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const space = cut.lastIndexOf(" ");
  return `${cut.slice(0, space > max * 0.6 ? space : max).replace(/[\s.,;:]+$/, "")}…`;
}

const pad = (n: number) => String(n).padStart(2, "0");

export function dateStamp(at: number): string {
  const d = new Date(at);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function timeStamp(at: number): string {
  const d = new Date(at);
  return `${dateStamp(at)} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function clock(at: number): string {
  const d = new Date(at);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function parseStamp(stamp: string): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}))?/.exec(stamp.trim());
  if (!m) return 0;
  return new Date(+m[1], +m[2] - 1, +m[3], +(m[4] ?? 0), +(m[5] ?? 0)).getTime();
}

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

export function ago(at: number, now: number): string {
  const d = Math.max(0, now - at);
  if (d < 45_000) return "just now";
  if (d < HOUR) return `${Math.max(1, Math.round(d / MIN))} min ago`;
  if (d < DAY) return `${Math.round(d / HOUR)} h ago`;
  const days = Math.round(d / DAY);
  return days === 1 ? "yesterday" : `${days} days ago`;
}

export function until(at: number, now: number): string {
  const d = at - now;
  if (d <= 0) return "overdue";
  if (d < HOUR) return `${Math.max(1, Math.round(d / MIN))} min left`;
  if (d < DAY) return `${Math.round(d / HOUR)} h left`;
  return `${Math.round(d / DAY)} days left`;
}

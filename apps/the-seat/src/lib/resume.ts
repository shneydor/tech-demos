import type { Files, Resume, ThreadNote } from "./types";
import { readThreads, threadPath } from "./notes";
import { endWithStop } from "./text";

/**
 * Answers "Where were we?" from the note files alone.
 * Correct a note by hand and the answer changes with it.
 */
export function buildResume(files: Files): Resume {
  const threads = readThreads(files);
  const active = threads.filter((t) => t.status === "active");
  const dormant = threads.filter((t) => t.status === "dormant");

  const decisions = threads
    .flatMap((t) =>
      t.knowledge
        .filter((k) => k.kind === "decision" && !k.superseded)
        .map((k, i) => ({ slug: t.slug, title: t.title, text: k.text, date: k.date, i })),
    )
    // Newest day first. Within a day, the later line in the note is the newer one.
    .sort((a, b) => b.date.localeCompare(a.date) || (a.slug === b.slug ? b.i - a.i : 0))
    .slice(0, 4)
    .map(({ i: _, ...d }) => d);

  const waiting = active.flatMap((t) =>
    t.activities
      .filter((a) => a.waiting)
      .map((a) => ({ slug: t.slug, title: t.title, agent: a.text.split(":")[0], ask: a.waiting ?? "" })),
  );

  const changed = active
    .filter((t) => t.brief.changed)
    .map((t) => ({ slug: t.slug, title: t.title, text: t.brief.changed ?? "" }));

  return {
    spoken: speak(active, waiting, changed),
    threads: [...active, ...dormant].map((t) => ({
      slug: t.slug,
      title: t.title,
      reached: t.brief.reached,
      open: t.brief.open,
      dormant: t.status === "dormant",
    })),
    decisions,
    waiting,
    changed,
    readFrom: ["index.md", ...active.map((t) => threadPath(t.slug))],
  };
}

const NUMBERS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine"];

/** Two or three short sentences, the way the essay's voice prompt asks for it. */
function speak(active: ThreadNote[], waiting: Resume["waiting"], changed: Resume["changed"]): string {
  const top = active[0];
  if (!top) return "Nothing is open. We can start anywhere.";
  const out: string[] = [];
  const reached = top.brief.reached ?? top.brief.settled;
  out.push(`We were on “${top.title}”.${reached ? ` It got to this: ${endWithStop(reached)}` : ""}`);
  if (top.brief.open) out.push(`Still open: ${endWithStop(top.brief.open)}`);
  if (waiting.length) {
    out.push(
      waiting.length === 1
        ? "One question needs your answer. It is in front of you."
        : `${NUMBERS[waiting.length] ?? waiting.length} questions need your answer. They are in front of you.`,
    );
  } else if (changed.length) {
    out.push(`While you were away: ${endWithStop(changed[0].text)}`);
  }
  return out.join(" ");
}

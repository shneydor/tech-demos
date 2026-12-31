import type { ReactNode } from "react";
import type { Analysis, MarkKind } from "../lib/analyze";
import type { Attempt } from "../lib/attempts";

const LEGEND: Record<MarkKind, string> = {
  evasion: "Dodge",
  filler: "Filler",
  hedge: "Hedge",
  ending: "Unclear ending",
  number: "Big number",
  concrete: "Made concrete",
};

export function MarkedTranscript({ attempt, analysis }: { attempt: Attempt; analysis: Analysis }) {
  const { text } = attempt;
  const { marks, steps } = analysis;
  const cuts = [...new Set([0, text.length, ...marks.flatMap((m) => [m.start, m.end]), ...steps.map((s) => s.at)])].sort(
    (a, b) => a - b,
  );

  const pieces: ReactNode[] = [];
  cuts.forEach((from, i) => {
    const step = steps.find((s) => s.at === from);
    if (step) {
      pieces.push(
        <span key={`step-${from}`} className="step-tag">
          {step.label}
        </span>,
      );
    }
    const to = cuts[i + 1];
    if (to === undefined) return;
    // Marks are listed by priority, so the first match wins where two overlap.
    const mark = marks.find((m) => m.start <= from && m.end >= to);
    const slice = text.slice(from, to);
    pieces.push(
      mark ? (
        <mark key={from} className={mark.kind} title={LEGEND[mark.kind]}>
          {slice}
        </mark>
      ) : (
        <span key={from}>{slice}</span>
      ),
    );
  });

  const kinds = (Object.keys(LEGEND) as MarkKind[]).filter((k) => marks.some((m) => m.kind === k));
  return (
    <section className="marked" aria-labelledby="marked-heading">
      <h2 id="marked-heading">Your words, marked up</h2>
      <p className="marked-text">{pieces}</p>
      {kinds.length > 0 && (
        <ul className="legend">
          {kinds.map((kind) => (
            <li key={kind}>
              <mark className={kind}>{LEGEND[kind]}</mark>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

import { CHECKS, type Analysis } from "../lib/analyze";
import { changeFor, MAX_ATTEMPTS, type Attempt, type Change } from "../lib/attempts";
import { StatusIcon } from "./StatusIcon";

export interface ScoredAttempt {
  attempt: Attempt;
  analysis: Analysis;
}

interface Props {
  history: ScoredAttempt[];
  shownId: number | null;
  stored: boolean;
  onShow: (id: number) => void;
  onClear: () => void;
}

const CHANGE_LABEL: Record<Change, string> = {
  improved: "Improved",
  slipped: "Slipped",
  same: "Same",
  none: "",
};

export function Progress({ history, shownId, stored, onShow, onClear }: Props) {
  if (history.length === 0) return null;
  const latest = history[history.length - 1];
  const previous = history[history.length - 2] ?? null;
  const changes = CHECKS.map((c) => changeFor(c.id, previous?.analysis ?? null, latest.analysis));
  const improved = changes.filter((c) => c === "improved").length;
  const slipped = changes.filter((c) => c === "slipped").length;

  const summary = !previous
    ? "Try again to see what changes."
    : improved + slipped === 0
      ? "No check changed since the attempt before."
      : `Since the attempt before: ${improved} improved, ${slipped} slipped.`;

  return (
    <section className="progress" aria-labelledby="progress-heading">
      <div className="progress-head">
        <div>
          <h2 id="progress-heading">Your last {MAX_ATTEMPTS} attempts</h2>
          <p className="muted">{summary}</p>
        </div>
        <button type="button" className="plain-button" onClick={onClear}>
          Clear attempts
        </button>
      </div>
      <table>
        <thead>
          <tr>
            <th scope="col">Check</th>
            {history.map(({ attempt }) => (
              <th scope="col" key={attempt.id} data-shown={attempt.id === shownId || undefined}>
                <button
                  type="button"
                  aria-pressed={attempt.id === shownId}
                  aria-label={`Show attempt ${attempt.id}: ${attempt.question}`}
                  title={attempt.question}
                  onClick={() => onShow(attempt.id)}
                >
                  #{attempt.id}
                  {attempt.source === "sample" && <small>Sample</small>}
                </button>
              </th>
            ))}
            <th scope="col">Change</th>
          </tr>
        </thead>
        <tbody>
          {CHECKS.map((check, row) => (
            <tr key={check.id}>
              <th scope="row">{check.label}</th>
              {history.map(({ attempt, analysis }) => {
                const result = analysis.checks[row];
                return (
                  <td key={attempt.id} data-shown={attempt.id === shownId || undefined}>
                    <StatusIcon status={result.status} />
                    <span className="cell-value">{result.value}</span>
                  </td>
                );
              })}
              <td className={`change ${changes[row]}`}>{CHANGE_LABEL[changes[row]]}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">Passing</th>
            {history.map(({ attempt, analysis }) => (
              <td key={attempt.id} data-shown={attempt.id === shownId || undefined}>
                {analysis.passed}/{analysis.scored}
              </td>
            ))}
            <td />
          </tr>
        </tfoot>
      </table>
      <p className="muted">
        {stored
          ? "Answers are saved only in this browser."
          : "This browser refused to save, so attempts will be gone when you leave."}
      </p>
    </section>
  );
}

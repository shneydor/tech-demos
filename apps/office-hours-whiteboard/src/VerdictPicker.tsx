import { verdictMeta, type Verdict } from "./bank";

const order: Verdict[] = ["strong", "push", "flag"];

export function VerdictPicker({
  value,
  onChange,
  label,
  compact = false,
}: {
  value: Verdict;
  onChange: (verdict: Verdict) => void;
  label: string;
  compact?: boolean;
}) {
  return (
    <div className={compact ? "verdicts compact" : "verdicts"} role="radiogroup" aria-label={label}>
      {order.map((verdict) => (
        <button
          key={verdict}
          type="button"
          className={`verdict-btn verdict-${verdict}`}
          aria-pressed={value === verdict}
          aria-label={verdictMeta[verdict].label}
          onClick={() => onChange(verdict)}
        >
          <i className={`swatch ${verdict}`} aria-hidden="true" />
          {compact ? null : verdictMeta[verdict].label}
        </button>
      ))}
    </div>
  );
}

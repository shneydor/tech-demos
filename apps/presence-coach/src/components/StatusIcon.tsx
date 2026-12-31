import type { Status } from "../lib/analyze";

export const STATUS_LABEL: Record<Status, string> = { pass: "Pass", fix: "Fix", skip: "Not scored" };

export function StatusIcon({ status }: { status: Status }) {
  return (
    <svg className={`status-icon ${status}`} viewBox="0 0 20 20" role="img" aria-label={STATUS_LABEL[status]}>
      {status === "pass" && <path d="M4.5 10.5l3.6 3.6 7.4-8" />}
      {status === "fix" && <path d="M10 4v7.5M10 15.6v.2" />}
      {status === "skip" && <path d="M5.5 10h9" />}
    </svg>
  );
}

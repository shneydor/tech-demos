import { t } from "../lib/i18n";
import type { Locale } from "../lib/types";

export function Inspector({ locale }: { locale: Locale }) {
  const copy = t(locale);
  return (
    <section className="panel inspector">
      <h2>{copy.skillTitle}</h2>
      <p className="panel-lead">{copy.skillLead}</p>
      <ol>
        {copy.steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
      <h3>{copy.trapsTitle}</h3>
      <ul>
        {copy.traps.map((trap) => (
          <li key={trap}>{trap}</li>
        ))}
      </ul>
      <h3>{copy.kindnessTitle}</h3>
      <p>{copy.kindness}</p>
      <p className="links">
        <a href="https://github.com/Miriam2040/company-wrapped" target="_blank" rel="noreferrer">
          {copy.repo}
        </a>
        <a href="https://x.com/MHorovicz/status/2133639276961153190" target="_blank" rel="noreferrer">
          {copy.bookmark}
        </a>
      </p>
    </section>
  );
}

import { LUMEN, PRESETS, scaleMonthly } from "../data/companies";
import { t } from "../lib/i18n";
import type { CompanyLedger, Locale, Look } from "../lib/types";

type Props = {
  ledger: CompanyLedger;
  locale: Locale;
  contrastNote: string | null;
  onChange: (next: CompanyLedger) => void;
  onPreset: (id: string) => void;
};

export function Editor({ ledger, locale, contrastNote, onChange, onPreset }: Props) {
  const copy = t(locale);

  const patch = (partial: Partial<CompanyLedger>) => onChange({ ...ledger, ...partial });

  return (
    <section className="panel editor">
      <h2>{copy.editor}</h2>
      <p className="panel-lead">{copy.editorHint}</p>
      <div className="chip-row">
        {PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            className={ledger.id === preset.id ? "chip on" : "chip"}
            onClick={() => onPreset(preset.id)}
          >
            {locale === "he" ? preset.nameHe : preset.name}
          </button>
        ))}
      </div>
      <label>
        {copy.companyName}
        <input
          value={locale === "he" ? ledger.nameHe : ledger.name}
          onChange={(event) => {
            const value = event.target.value;
            if (locale === "he") {
              patch({
                nameHe: value,
                name: ledger.name === ledger.nameHe ? value : ledger.name,
              });
            } else {
              patch({
                name: value,
                nameHe: ledger.nameHe === ledger.name ? value : ledger.nameHe,
              });
            }
          }}
        />
      </label>
      <label>
        {copy.brandColor}
        <span className="color-row">
            <input
            type="color"
            dir="ltr"
            value={/^#[0-9a-fA-F]{6}$/.test(ledger.brandColor) ? ledger.brandColor : "#c5d5b0"}
            onChange={(event) => patch({ brandColor: event.target.value })}
          />
          <input
            dir="ltr"
            value={ledger.brandColor}
            onChange={(event) => patch({ brandColor: event.target.value })}
            spellCheck={false}
          />
        </span>
      </label>
      <label>
        {copy.look}
        <select value={ledger.look} onChange={(event) => patch({ look: event.target.value as Look })}>
          <option value="soft">Soft</option>
          <option value="pop">Pop</option>
          <option value="mono">Mono</option>
        </select>
      </label>
      <label>
        {copy.productUpdates}
        <input
          type="number"
          min={0}
          value={ledger.productUpdates}
          onChange={(event) => {
            const productUpdates = Math.max(0, Number.parseInt(event.target.value || "0", 10) || 0);
            patch({
              productUpdates,
              monthlyUpdates: scaleMonthly(ledger.monthlyShape, productUpdates),
            });
          }}
        />
      </label>
      <label>
        {copy.aiShare}
        <input
          type="number"
          min={0}
          max={100}
          value={ledger.aiShare}
          onChange={(event) => patch({ aiShare: Math.min(100, Math.max(0, Number.parseInt(event.target.value || "0", 10) || 0)) })}
        />
      </label>
      <label>
        {copy.coffees}
        <input
          type="number"
          min={0}
          value={ledger.coffeesPerDay}
          onChange={(event) => patch({ coffeesPerDay: Math.max(0, Number.parseInt(event.target.value || "0", 10) || 0) })}
        />
      </label>
      <label>
        {copy.headcount}
        <input
          type="number"
          min={1}
          value={ledger.headcountEnd}
          onChange={(event) => patch({ headcountEnd: Math.max(1, Number.parseInt(event.target.value || "1", 10) || 1) })}
        />
      </label>
      <label>
        {copy.lateMessages}
        <input
          type="number"
          min={0}
          value={ledger.lateMessages}
          onChange={(event) => patch({ lateMessages: Math.max(0, Number.parseInt(event.target.value || "0", 10) || 0) })}
        />
      </label>
      {contrastNote === "adjusted" ? <p className="note">{copy.contrastAdjusted}</p> : null}
      {contrastNote === "invalid" ? <p className="note">{copy.contrastInvalid}</p> : null}
      {ledger.id !== LUMEN.id && ledger.id !== "ashmere" ? null : (
        <p className="note">{copy.fictional}</p>
      )}
    </section>
  );
}

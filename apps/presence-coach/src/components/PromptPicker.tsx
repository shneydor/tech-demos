import { PROMPTS, type PromptId } from "../lib/prompts";

interface Props {
  selected: PromptId;
  details: Record<PromptId, string>;
  disabled: boolean;
  onSelect: (id: PromptId) => void;
  onDetail: (id: PromptId, value: string) => void;
}

export function PromptPicker({ selected, details, disabled, onSelect, onDetail }: Props) {
  const field = PROMPTS.find((p) => p.id === selected)?.field;
  return (
    <fieldset className="prompts" disabled={disabled}>
      <legend>Pick a question</legend>
      <div className="prompt-options">
        {PROMPTS.map((prompt) => (
          <label key={prompt.id} className="prompt-option">
            <input
              type="radio"
              name="prompt"
              value={prompt.id}
              checked={selected === prompt.id}
              onChange={() => onSelect(prompt.id)}
            />
            <span className="prompt-title">{prompt.title}</span>
            <span className="prompt-hint">{prompt.hint}</span>
          </label>
        ))}
      </div>
      {field && (
        <label className="prompt-field">
          <span>{field.label}</span>
          <input
            type="text"
            value={details[selected]}
            maxLength={140}
            placeholder={field.placeholder}
            onChange={(e) => onDetail(selected, e.target.value)}
          />
        </label>
      )}
    </fieldset>
  );
}

import { Check, Copy, Download, FileUp } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Engine } from "../engine";
import { LIMITS, parseMapping, serializeMapping } from "../lib/mapping";
import type { Mapping } from "../lib/types";

function ExportBody({ mapping }: { mapping: Mapping }) {
  const [copied, setCopied] = useState<"yes" | "failed" | null>(null);
  const text = useRef<HTMLTextAreaElement>(null);
  const json = serializeMapping(mapping);

  const download = () => {
    const url = URL.createObjectURL(new Blob([json], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `remoteflow-mapper-${mapping.layout}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(json);
      setCopied("yes");
    } catch {
      text.current?.select();
      setCopied("failed");
    }
  };

  return (
    <>
      <p>This is the mapping for {mapping.name}. Import it in another browser to get the same buttons.</p>
      <textarea ref={text} readOnly value={json} aria-label="Mapping JSON" spellCheck={false} />
      {copied === "failed" && <p role="status">The browser blocked copying. The text is selected, so copy it by hand.</p>}
      <div className="dialog-actions">
        <button type="button" className="primary" onClick={download}>
          <Download size={16} aria-hidden /> Download
        </button>
        <button type="button" onClick={copy}>
          {copied === "yes" ? <Check size={16} aria-hidden /> : <Copy size={16} aria-hidden />}
          {copied === "yes" ? "Copied" : "Copy"}
        </button>
      </div>
    </>
  );
}

function ImportBody({ engine, onDone }: { engine: Engine; onDone: () => void }) {
  const [text, setText] = useState("");
  const [errors, setErrors] = useState<string[]>([]);

  const submit = () => {
    const result = parseMapping(text);
    if (!result.ok) return setErrors(result.errors);
    engine.importMapping(result.mapping);
    onDone();
  };

  return (
    <>
      <p>Paste a mapping or choose a file. It replaces your current mapping for the same preset.</p>
      <textarea
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          setErrors([]);
        }}
        aria-label="Mapping JSON to import"
        aria-invalid={errors.length > 0}
        spellCheck={false}
      />
      {errors.length > 0 && (
        <div className="errors" role="alert">
          <strong>Nothing was imported.</strong>
          <ul>
            {errors.slice(0, 6).map((error) => (
              <li key={error}>{error}</li>
            ))}
            {errors.length > 6 && <li>And {errors.length - 6} more.</li>}
          </ul>
        </div>
      )}
      <div className="dialog-actions">
        <button type="button" className="primary" disabled={!text.trim()} onClick={submit}>
          Import
        </button>
        <label className="file">
          <FileUp size={16} aria-hidden /> Choose file
          <input
            type="file"
            accept=".json,application/json"
            onChange={async (event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (!file) return;
              if (file.size > LIMITS.fileBytes) return setErrors(["The file is larger than 64 KB."]);
              setErrors([]);
              setText(await file.text());
            }}
          />
        </label>
      </div>
    </>
  );
}

interface Props {
  engine: Engine;
  mapping: Mapping;
  mode: "import" | "export";
  onClose: () => void;
}

export function TransferDialog({ engine, mapping, mode, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-labelledby="transfer-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => event.target === event.currentTarget && onClose()}
    >
      <div className="dialog-body">
        <header>
          <h2 id="transfer-title">{mode === "export" ? "Export mapping" : "Import mapping"}</h2>
          <button type="button" className="quiet" onClick={onClose}>
            Close
          </button>
        </header>
        {mode === "export" ? <ExportBody mapping={mapping} /> : <ImportBody engine={engine} onDone={onClose} />}
      </div>
    </dialog>
  );
}

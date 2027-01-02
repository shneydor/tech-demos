import { useEffect, useState, useSyncExternalStore } from "react";
import { Desktop } from "./components/Desktop";
import { Device } from "./components/Device";
import { Editor } from "./components/Editor";
import { EventLog } from "./components/EventLog";
import { TransferDialog } from "./components/TransferDialog";
import type { Engine } from "./engine";
import { LAYOUTS } from "./lib/mapping";
import { LAYOUT_IDS } from "./lib/types";

export function App({ engine }: { engine: Engine }) {
  const snapshot = useSyncExternalStore(engine.subscribe, engine.getSnapshot);
  const [transfer, setTransfer] = useState<"import" | "export" | null>(null);
  const { mapping } = engine;
  const { macro } = snapshot;

  useEffect(() => engine.attach(), [engine]);

  return (
    <>
      <header className="top">
        <div className="title">
          <h1>RemoteFlow Mapper</h1>
          <p>Turn any controller into a voice-coding remote. Unofficial browser demo.</p>
        </div>
        <fieldset className="presets">
          <legend className="sr-only">Preset</legend>
          {LAYOUT_IDS.map((id) => (
            <label key={id}>
              <input type="radio" name="preset" checked={mapping.layout === id} onChange={() => engine.setLayout(id)} />
              <span>{LAYOUTS[id].label}</span>
            </label>
          ))}
        </fieldset>
        <div className="top-actions">
          <button type="button" onClick={() => setTransfer("import")}>
            Import
          </button>
          <button type="button" onClick={() => setTransfer("export")}>
            Export
          </button>
          <button type="button" onClick={engine.resetLayout}>
            Reset preset
          </button>
        </div>
      </header>

      <main>
        <Device engine={engine} snapshot={snapshot} mapping={mapping} />
        <Desktop
          engine={engine}
          snapshot={snapshot}
          showCursor={mapping.layout === "remote" || snapshot.gamepads.length > 0}
        />
        <Editor engine={engine} snapshot={snapshot} mapping={mapping} />
        <EventLog engine={engine} log={snapshot.log} />
      </main>

      {macro && (
        <div className="macro-bar" role="status">
          <span>
            <strong>{macro.name}</strong> Step {macro.step} of {macro.total}
          </span>
          <progress max={macro.total} value={macro.step} aria-label="Batch progress" />
          <button type="button" onClick={engine.stopMacro}>
            Stop
          </button>
        </div>
      )}

      <footer>
        <p>
          <strong>Unofficial demo, not RemoteFlow itself.</strong> A web page cannot read an Apple TV remote or a DJI
          mic, so the controllers, desktop, assistant and replies here are simulations. Real keys and gamepads do work.{" "}
          {snapshot.storageOk
            ? "Your mapping is saved in this browser only."
            : "This browser is blocking storage, so your mapping will not be saved."}
        </p>
        <p>
          The idea comes from{" "}
          <a href="https://x.com/openmys/status/2138179820043501652">@openmys's RemoteFlow post</a> and{" "}
          <a href="https://x.com/openmys/status/2137852280418468260">the DJI Mic 3 post it quotes</a>. The real Mac app
          is <a href="https://github.com/JosssphZhou/RemoteFlow">RemoteFlow on GitHub</a>. The mic project is a fork of{" "}
          <a href="https://github.com/Misakago/dji-vibe-mic">dji-vibe-mic</a> by{" "}
          <a href="https://x.com/misakagogogo">@misakagogogo</a>. No code or artwork from those projects is used, and
          these presets are not their default layouts. Not affiliated with Apple or DJI.
        </p>
      </footer>

      {transfer && (
        <TransferDialog engine={engine} mapping={mapping} mode={transfer} onClose={() => setTransfer(null)} />
      )}
    </>
  );
}

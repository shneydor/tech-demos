import "@fontsource/barlow/400.css";
import "@fontsource/barlow/500.css";
import "@fontsource/barlow/600.css";
import "@fontsource/barlow-semi-condensed/500.css";
import "@fontsource/barlow-semi-condensed/600.css";
import "@fontsource/barlow-semi-condensed/700.css";
import "@sg/styles/base.css";
import "@sg/styles/shell.css";
import "@sg/styles/tokens.css";
import { boot } from "@sg/app/boot";
import { drawApart } from "@sg/art/drawn";
import { useUI } from "@sg/store/uiStore";
import { setConsoleFunction } from "three";
import { fitWhenReady } from "./lib/stageActions";

// react-three-fiber still builds THREE.Clock. three r187 warns about that on every start.
setConsoleFunction((type, message, ...params) => {
  if (type === "warn" && message.startsWith("THREE.Clock:")) return;
  const trace = params[0] as { isStackTrace?: boolean; getError?: (text: string) => Error } | undefined;
  if (type !== "log" && trace?.isStackTrace && trace.getError) {
    const write = type === "error" ? console.error : console.warn;
    write(trace.getError(message));
    return;
  }
  if (type === "error") console.error(message, ...params);
  else if (type === "warn") console.warn(message, ...params);
  else console.log(message, ...params);
});

const params = new URLSearchParams(window.location.search);
const defaults: Record<string, string> = {
  sample: "ai-software-factory",
  ui: "0",
  app: "factory",
  shell: "full",
  theme: "dark",
  mode: "2d",
};
let changed = false;
for (const [key, value] of Object.entries(defaults)) {
  if (!params.has(key)) {
    params.set(key, value);
    changed = true;
  }
}
if (changed) {
  const next = `${window.location.pathname}?${params.toString()}${window.location.hash}`;
  window.history.replaceState(null, "", next);
}

// SVG pictures of a drawing are drawn in a hidden frame, the same way the editor starts.
drawApart();
const askedView = params.get("view");
boot();
if (!askedView) useUI.getState().setFactoryView("build");
fitWhenReady();

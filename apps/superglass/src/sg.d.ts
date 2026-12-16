/** Ambient modules for the pinned Superglass client. Vite resolves `@sg` to its source. */

interface ZustandStore<T> {
  <S>(selector: (state: T) => S): S;
  getState: () => T;
  subscribe: (listener: (state: T, previous: T) => void) => () => void;
}

declare module "@sg/app/boot" {
  export function boot(): void;
}

declare module "@sg/App" {
  import type { ReactElement } from "react";
  export default function App(): ReactElement;
}

declare module "@sg/art/drawn" {
  export function drawApart(): void;
}

declare module "@sg/api/ops" {
  import type { ApplyResult, DemoDoc } from "./lib/types";
  export function applyOps(doc: DemoDoc, ops: readonly unknown[]): ApplyResult;
}

declare module "@sg/samples" {
  import type { DemoDoc } from "./lib/types";
  export function loadSample(id: string): DemoDoc | null;
}

declare module "@sg/store/docStore" {
  import type { DocStore } from "./lib/types";
  export const useDoc: ZustandStore<DocStore>;
}

declare module "@sg/store/uiStore" {
  import type { UiStore } from "./lib/types";
  export const useUI: ZustandStore<UiStore>;
}

declare module "@sg/factory" {
  import type { RunStore } from "./lib/types";
  export const useRun: ZustandStore<RunStore>;
  export function pickScenario(id: string | null, opts?: { remember?: boolean }): void;
}

declare module "@sg/commands/present" {
  export function startPresenting(): void;
  export function endPresenting(): void;
}

declare module "@sg/commands/slides" {
  import type { Slides } from "./lib/types";
  export function slidesNow(): Slides;
}

declare module "@sg/scene/bridge" {
  export const bridge: {
    camera: null | {
      setView: (preset: "top" | "front" | "side" | "iso") => void;
      fit: (what?: "all") => void;
    };
  };
}

declare module "@sg/ui/factory/slots" {
  export function factoryViewParts(view: string): Record<string, unknown>;
}

declare module "three" {
  export function setConsoleFunction(
    fn: (type: string, message: string, ...params: unknown[]) => void,
  ): void;
}

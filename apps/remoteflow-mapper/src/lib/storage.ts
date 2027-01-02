import { presetMapping, validateMapping } from "./mapping";
import { LAYOUT_IDS, type LayoutId, type Mapping } from "./types";

const KEY = "remoteflow-mapper:v1";

export interface Saved {
  active: LayoutId;
  /** Edits are kept per layout, so trying another preset does not lose them. */
  mappings: Record<LayoutId, Mapping>;
}

type Store = Pick<Storage, "getItem" | "setItem">;

/** Anything missing or damaged falls back to its preset. */
export function load(store: Store | undefined): Saved {
  const saved: Saved = {
    active: "remote",
    mappings: {
      dji: presetMapping("dji"),
      remote: presetMapping("remote"),
      macropad: presetMapping("macropad"),
    },
  };
  try {
    const data = JSON.parse(store?.getItem(KEY) ?? "null");
    if (LAYOUT_IDS.includes(data?.active)) saved.active = data.active;
    for (const layout of LAYOUT_IDS) {
      const result = validateMapping(data?.mappings?.[layout]);
      if (result.ok && result.mapping.layout === layout) saved.mappings[layout] = result.mapping;
    }
  } catch {
    // Unreadable storage: start from the presets.
  }
  return saved;
}

export function save(store: Store | undefined, saved: Saved): boolean {
  try {
    if (!store) return false;
    store.setItem(KEY, JSON.stringify(saved));
    return true;
  } catch {
    return false;
  }
}

/** Reading `localStorage` itself throws when site data is blocked. */
export function browserStore(): Store | undefined {
  try {
    return globalThis.localStorage;
  } catch {
    return undefined;
  }
}

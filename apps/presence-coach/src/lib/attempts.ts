import { analyze, type Analysis, type AnswerInput, type CheckId, type Status } from "./analyze";

export type Source = "spoken" | "typed" | "sample";

/** Only the answer is stored. Results are recomputed, since the same answer always scores the same. */
export interface Attempt extends AnswerInput {
  id: number;
  at: number;
  question: string;
  source: Source;
}

export const MAX_ATTEMPTS = 5;
export const STORAGE_KEY = "presence-coach:attempts:v1";

type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;

/** Reading window.localStorage throws when a browser blocks site data. */
export function browserStore(): Store {
  try {
    return window.localStorage;
  } catch {
    return {
      getItem: () => null,
      setItem: () => {
        throw new Error("Storage is blocked");
      },
      removeItem: () => {},
    };
  }
}

export function addAttempt(attempts: Attempt[], next: Omit<Attempt, "id">): Attempt[] {
  const id = attempts.reduce((max, a) => Math.max(max, a.id), 0) + 1;
  return [...attempts, { ...next, id }].slice(-MAX_ATTEMPTS);
}

function isAttempt(value: unknown): value is Attempt {
  if (typeof value !== "object" || value === null) return false;
  const a = value as Record<string, unknown>;
  const optionalNumber = a.durationSec === undefined || typeof a.durationSec === "number";
  const optionalPauses =
    a.pauses === undefined || (Array.isArray(a.pauses) && a.pauses.every((p) => typeof p === "number"));
  return (
    typeof a.id === "number" &&
    typeof a.at === "number" &&
    typeof a.question === "string" &&
    typeof a.text === "string" &&
    (a.source === "spoken" || a.source === "typed" || a.source === "sample") &&
    optionalNumber &&
    optionalPauses &&
    analyze({ text: a.text }) !== null
  );
}

export function loadAttempts(store: Store): Attempt[] {
  try {
    const parsed: unknown = JSON.parse(store.getItem(STORAGE_KEY) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter(isAttempt).slice(-MAX_ATTEMPTS) : [];
  } catch {
    return [];
  }
}

/** Returns false when the browser refuses to store, for example in some private modes. */
export function saveAttempts(store: Store, attempts: Attempt[]): boolean {
  try {
    if (attempts.length === 0) store.removeItem(STORAGE_KEY);
    else store.setItem(STORAGE_KEY, JSON.stringify(attempts));
    return true;
  } catch {
    return false;
  }
}

export type Change = "improved" | "slipped" | "same" | "none";

const RANK: Record<Status, number | null> = { pass: 1, fix: 0, skip: null };

export function changeFor(id: CheckId, before: Analysis | null, after: Analysis): Change {
  const rank = (a: Analysis | null) => {
    const check = a?.checks.find((c) => c.id === id);
    return check ? RANK[check.status] : null;
  };
  const from = rank(before);
  const to = rank(after);
  if (from === null || to === null) return "none";
  if (to > from) return "improved";
  if (to < from) return "slipped";
  return "same";
}

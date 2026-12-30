import { useEffect, useState, useSyncExternalStore } from "react";
import { step, type Action } from "./engine";
import { seedState, STATE_VERSION } from "./seed";
import type { SeatState } from "./types";

const STORAGE_KEY = "tech-demos/the-seat/v1";
const CHANNEL = "tech-demos/the-seat";
const LOCK = "tech-demos/the-seat/engine";

/** Words as they are being said or typed. Shared between windows, never saved. */
export interface Live {
  text: string;
  mode: "idle" | "listening" | "typing";
}

type Message =
  | { t: "hello" }
  | { t: "state"; state: SeatState }
  | { t: "act"; action: Action }
  | { t: "live"; live: Live }
  | { t: "reset" };

export interface Snapshot {
  state: SeatState;
  live: Live;
  /** True in the one window that runs the engine. */
  leading: boolean;
}

function load(): SeatState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const saved = JSON.parse(raw) as SeatState;
    const whole =
      saved?.version === STATE_VERSION && Array.isArray(saved.events) && Array.isArray(saved.jobs) && Array.isArray(saved.items) && !!saved.files;
    return whole ? saved : null;
  } catch {
    return null;
  }
}

/**
 * One window runs the engine at a time: the one holding the Web Lock. The others
 * send it their actions and draw what comes back. When it closes, the browser hands
 * the lock to the next window, which carries on from localStorage.
 */
class SeatStore {
  private snapshot: Snapshot = {
    state: load() ?? seedState(Date.now()),
    live: { text: "", mode: "idle" },
    leading: false,
  };
  private settled = false;
  private waiting: Action[] = [];
  private listeners = new Set<() => void>();
  private channel = "BroadcastChannel" in window ? new BroadcastChannel(CHANNEL) : null;

  constructor() {
    this.channel?.addEventListener("message", (e: MessageEvent<Message>) => this.receive(e.data));
    void this.elect();
    // Every window ticks. A hidden leader has slow timers, but messages still reach it on time.
    setInterval(() => this.dispatch({ type: "tick" }), 1000);
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };
  get = () => this.snapshot;

  dispatch = (action: Action) => {
    if (this.snapshot.leading) this.apply(action);
    else if (this.settled) this.send({ t: "act", action });
    else if (action.type !== "tick") this.waiting.push(action);
  };

  setLive = (live: Live) => {
    const old = this.snapshot.live;
    if (old.text === live.text && old.mode === live.mode) return;
    this.update({ live });
    this.send({ t: "live", live });
  };

  reset = () => {
    if (!this.snapshot.leading) return this.send({ t: "reset" });
    this.commit(seedState(Date.now()));
  };

  private async elect() {
    const forever = () => new Promise<void>(() => {});
    if (!navigator.locks) return this.lead();
    await navigator.locks.request(LOCK, { ifAvailable: true }, (lock) => {
      if (!lock) return;
      this.lead();
      return forever();
    });
    this.settle();
    this.send({ t: "hello" });
    await navigator.locks.request(LOCK, () => {
      this.lead();
      return forever();
    });
  }

  private lead() {
    this.update({ leading: true });
    this.commit(load() ?? this.snapshot.state);
    this.settle();
  }

  private settle() {
    this.settled = true;
    const queued = this.waiting;
    this.waiting = [];
    for (const action of queued) this.dispatch(action);
  }

  private receive(message: Message) {
    const { leading } = this.snapshot;
    if (message.t === "live") this.update({ live: message.live });
    else if (message.t === "state" && !leading) this.update({ state: message.state });
    else if (message.t === "act" && leading) this.apply(message.action);
    else if (message.t === "reset" && leading) this.reset();
    else if (message.t === "hello" && leading) this.send({ t: "state", state: this.snapshot.state });
  }

  private apply(action: Action) {
    const next = step(this.snapshot.state, action, Date.now());
    if (next !== this.snapshot.state) this.commit(next);
  }

  private commit(state: SeatState) {
    this.update({ state });
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Storage can be full or blocked. The windows stay in step without it.
    }
    this.send({ t: "state", state });
  }

  private update(part: Partial<Snapshot>) {
    this.snapshot = { ...this.snapshot, ...part };
    for (const listener of this.listeners) listener();
  }

  private send(message: Message) {
    this.channel?.postMessage(message);
  }
}

export const store = new SeatStore();

export const useSeat = () => useSyncExternalStore(store.subscribe, store.get);

export function useNow(everyMs = 1000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), everyMs);
    return () => clearInterval(timer);
  }, [everyMs]);
  return now;
}

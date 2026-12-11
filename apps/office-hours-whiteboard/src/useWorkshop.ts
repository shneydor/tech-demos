import { useCallback, useEffect, useRef, useState } from "react";
import {
  emptyWorkshop,
  isWorkshopState,
  reduce,
  type Action,
  type WorkshopState,
} from "./model";

export const STORAGE_KEY = "office-hours-whiteboard:workshop:v1";
const CHANNEL = "office-hours-whiteboard";

type Envelope =
  | { kind: "hello"; tabId: string }
  | { kind: "state"; tabId: string; state: WorkshopState };

function readStorage(): WorkshopState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isWorkshopState(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function stamp(next: WorkshopState, prev: WorkshopState): WorkshopState {
  const now = Date.now();
  return { ...next, updatedAt: Math.max(now, prev.updatedAt + 1) };
}

export function useWorkshop() {
  const [state, setState] = useState<WorkshopState>(() => readStorage() ?? emptyWorkshop());
  const stateRef = useRef(state);
  stateRef.current = state;
  const tabId = useRef(uidTab());
  const channelRef = useRef<BroadcastChannel | null>(null);
  const [channelReady, setChannelReady] = useState(false);

  const applyIncoming = useCallback((incoming: WorkshopState) => {
    if (!isWorkshopState(incoming)) return;
    if (incoming.updatedAt < stateRef.current.updatedAt) return;
    stateRef.current = incoming;
    setState(incoming);
  }, []);

  useEffect(() => {
    let channel: BroadcastChannel | null = null;
    try {
      channel = new BroadcastChannel(CHANNEL);
    } catch {
      channel = null;
    }
    channelRef.current = channel;
    setChannelReady(Boolean(channel));

    const onMessage = (event: MessageEvent<Envelope>) => {
      const data = event.data;
      if (!data || data.tabId === tabId.current) return;
      if (data.kind === "hello") {
        channel?.postMessage({
          kind: "state",
          tabId: tabId.current,
          state: stateRef.current,
        } satisfies Envelope);
        return;
      }
      if (data.kind === "state") {
        if (data.state.updatedAt < stateRef.current.updatedAt) {
          channel?.postMessage({
            kind: "state",
            tabId: tabId.current,
            state: stateRef.current,
          } satisfies Envelope);
          return;
        }
        applyIncoming(data.state);
      }
    };

    const onStorage = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY || !event.newValue) return;
      try {
        const parsed: unknown = JSON.parse(event.newValue);
        if (isWorkshopState(parsed)) applyIncoming(parsed);
      } catch {
        /* ignore broken storage */
      }
    };

    channel?.addEventListener("message", onMessage);
    window.addEventListener("storage", onStorage);
    channel?.postMessage({ kind: "hello", tabId: tabId.current } satisfies Envelope);

    return () => {
      channel?.removeEventListener("message", onMessage);
      channel?.close();
      channelRef.current = null;
      window.removeEventListener("storage", onStorage);
    };
  }, [applyIncoming]);

  const dispatch = useCallback((action: Action) => {
    const current = stateRef.current;
    const next = stamp(reduce(current, action), current);
    stateRef.current = next;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* private mode or a full disk */
    }
    channelRef.current?.postMessage({
      kind: "state",
      tabId: tabId.current,
      state: next,
    } satisfies Envelope);
    setState(next);
  }, []);

  return { state, dispatch, channelReady };
}

function uidTab(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `tab-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

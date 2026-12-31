/** The mock coding assistant. Nothing here calls a model: replies and changes are scripted. */

export interface Change {
  file: string;
  removed: string[];
  added: string[];
  approved: boolean;
}

export interface Message {
  id: number;
  role: "user" | "assistant";
  text: string;
  change?: Change;
}

export const APPS = ["assistant", "editor", "terminal"] as const;
export type AppId = (typeof APPS)[number];

export const APP_LABELS: Record<AppId, string> = {
  assistant: "Assistant",
  editor: "Editor",
  terminal: "Terminal",
};

interface Snapshot {
  draft: string;
  messages: Message[];
  label: string;
}

export interface AssistantState {
  draft: string;
  /** Words the recognizer has not finalized yet. */
  interim: string;
  dictating: boolean;
  /** This dictation already has an undo entry. */
  dictationSaved: boolean;
  messages: Message[];
  history: Snapshot[];
  app: AppId;
  nextId: number;
}

export type AssistantEvent =
  | { type: "type"; text: string }
  | { type: "dictation-start" }
  | { type: "dictation-interim"; text: string }
  | { type: "dictation-final"; text: string }
  | { type: "dictation-stop" }
  | { type: "newline" }
  | { type: "send" }
  | { type: "reply"; to: number }
  | { type: "approve" }
  | { type: "undo" }
  | { type: "switch" }
  | { type: "open"; app: AppId };

export interface StepResult {
  state: AssistantState;
  /** What visibly happened, for the event log. */
  note: string;
  changed: boolean;
}

const HISTORY_LIMIT = 50;

export const SCRIPTED_REPLIES: { text: string; change: Omit<Change, "approved"> }[] = [
  {
    text: "I can do that with one small edit. Approve it to apply.",
    change: {
      file: "settings.tsx",
      removed: ['<Page title="Settings">'],
      added: ['<Page title="Settings">', "  <ThemeToggle />"],
    },
  },
  {
    text: "Here is the change I would make. Approve it to apply.",
    change: {
      file: "search.ts",
      removed: ["onInput(query)"],
      added: ["debounce(() => onInput(query), 200)"],
    },
  },
  {
    text: "This needs one new test. Approve it to apply.",
    change: {
      file: "login.test.ts",
      removed: [],
      added: ['test("rejects an empty password", () => {', '  expect(login("")).toBe(false)', "})"],
    },
  },
];

export function initialAssistant(): AssistantState {
  return {
    draft: "",
    interim: "",
    dictating: false,
    dictationSaved: false,
    messages: [],
    history: [],
    app: "assistant",
    nextId: 1,
  };
}

function joinWords(before: string, words: string): string {
  const clean = words.trim();
  if (!clean) return before;
  return before === "" || /\s$/.test(before) ? before + clean : `${before} ${clean}`;
}

function remember(state: AssistantState, label: string): AssistantState {
  const snapshot = { draft: state.draft, messages: state.messages, label };
  return {
    ...state,
    dictationSaved: false,
    history: [...state.history, snapshot].slice(-HISTORY_LIMIT),
  };
}

function commitWords(state: AssistantState, words: string): AssistantState {
  const draft = joinWords(state.draft, words);
  if (draft === state.draft) return { ...state, interim: "" };
  const saved = state.dictationSaved ? state : remember(state, "dictation");
  return { ...saved, draft, interim: "", dictationSaved: true };
}

function insertReply(messages: Message[], to: number, reply: Message): Message[] {
  const index = messages.findIndex((message) => message.id === to);
  return index < 0 ? messages : messages.toSpliced(index + 1, 0, reply);
}

export function visibleDraft(state: AssistantState): string {
  return joinWords(state.draft, state.interim);
}

export function approvedChanges(state: AssistantState): Change[] {
  return state.messages.flatMap((message) => (message.change?.approved ? [message.change] : []));
}

export function stepAssistant(state: AssistantState, event: AssistantEvent): StepResult {
  const done = (next: AssistantState, note: string): StepResult => ({ state: next, note, changed: true });
  const idle = (note: string): StepResult => ({ state, note, changed: false });

  switch (event.type) {
    case "type": {
      const base = state.history.at(-1)?.label === "typing" ? state : remember(state, "typing");
      return done({ ...base, draft: event.text, interim: "" }, "Edited the prompt");
    }
    case "dictation-start":
      return done({ ...state, dictating: true, dictationSaved: false, app: "assistant" }, "Dictation on");
    case "dictation-interim":
      return done({ ...state, interim: event.text }, "Heard words");
    case "dictation-final":
      return done(commitWords(state, event.text), "Added words");
    case "dictation-stop":
      return done({ ...commitWords(state, state.interim), dictating: false }, "Dictation off");
    case "newline": {
      const committed = commitWords(state, state.interim);
      return done(
        { ...remember(committed, "new line"), draft: `${committed.draft}\n`, app: "assistant" },
        "Added a new line",
      );
    }
    case "send": {
      const committed = commitWords(state, state.interim);
      const text = committed.draft.trim();
      if (!text) return idle("Nothing to send");
      const saved = remember(committed, "send");
      return done(
        {
          ...saved,
          draft: "",
          messages: [...saved.messages, { id: saved.nextId, role: "user", text }],
          nextId: saved.nextId + 1,
          app: "assistant",
        },
        "Sent the prompt",
      );
    }
    case "reply": {
      if (!state.messages.some((message) => message.id === event.to)) return idle("Prompt was undone");
      const turn = state.messages.filter((message) => message.role === "assistant").length;
      const script = SCRIPTED_REPLIES[turn % SCRIPTED_REPLIES.length]!;
      const reply: Message = {
        id: state.nextId,
        role: "assistant",
        text: script.text,
        change: { ...script.change, approved: false },
      };
      return done(
        {
          ...state,
          messages: insertReply(state.messages, event.to, reply),
          // Older snapshots that hold this prompt get the reply too, so undoing
          // a later step does not make the reply vanish.
          history: state.history.map((snapshot) => ({
            ...snapshot,
            messages: insertReply(snapshot.messages, event.to, reply),
          })),
          nextId: state.nextId + 1,
        },
        "Scripted reply",
      );
    }
    case "approve": {
      const target = state.messages.findLast((message) => message.change && !message.change.approved);
      if (!target?.change) return idle("Nothing to approve");
      const change = { ...target.change, approved: true };
      const saved = remember(state, "approval");
      return done(
        {
          ...saved,
          messages: saved.messages.map((message) => (message === target ? { ...message, change } : message)),
          app: "assistant",
        },
        `Approved the change to ${change.file}`,
      );
    }
    case "undo": {
      const snapshot = state.history.at(-1);
      if (!snapshot) return idle("Nothing to undo");
      return done(
        {
          ...state,
          draft: snapshot.draft,
          interim: "",
          messages: snapshot.messages,
          history: state.history.slice(0, -1),
          dictationSaved: false,
          app: "assistant",
        },
        `Undid ${snapshot.label}`,
      );
    }
    case "switch": {
      const app = APPS[(APPS.indexOf(state.app) + 1) % APPS.length]!;
      return done({ ...state, app }, `Switched to ${APP_LABELS[app]}`);
    }
    case "open":
      return done({ ...state, app: event.app }, `Opened ${APP_LABELS[event.app]}`);
  }
}

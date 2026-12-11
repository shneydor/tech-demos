import {
  aetnaClose,
  byId,
  premisePrompts,
  sequenceFor,
  type Question,
  type Track,
  type Verdict,
} from "./bank";

export type PushedQuestion = {
  id: string;
  phase: string;
  theme: string;
  group: Question["group"];
  ask: string;
  support?: string;
};

export type Note = {
  id: string;
  questionId: string;
  text: string;
  verdict: Verdict;
  example: boolean;
};

export type WorkshopState = {
  title: string;
  context: string;
  track: Track;
  intrapreneurship: boolean;
  pushed: PushedQuestion[];
  activeId: string | null;
  notes: Note[];
  sampleLoaded: boolean;
  updatedAt: number;
};

export type Action =
  | { type: "reset" }
  | { type: "load-sample" }
  | { type: "set-title"; title: string }
  | { type: "set-context"; context: string }
  | { type: "set-track"; track: Track }
  | { type: "set-intra"; value: boolean }
  | { type: "push-question"; id: string }
  | { type: "focus"; id: string }
  | { type: "add-note"; questionId: string; text: string; verdict: Verdict; example: boolean }
  | { type: "edit-note"; id: string; text: string }
  | { type: "set-verdict"; id: string; verdict: Verdict }
  | { type: "delete-note"; id: string };

const SAMPLE_IDS = ["goal", "demand", "status", "who", "wedge"];

export function emptyWorkshop(): WorkshopState {
  return {
    title: "",
    context: "",
    track: "startup",
    intrapreneurship: true,
    pushed: [],
    activeId: null,
    notes: [],
    sampleLoaded: false,
    updatedAt: 0,
  };
}

export function uid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `id-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function snapshot(question: Question, intra: boolean): PushedQuestion {
  return {
    id: question.id,
    phase: question.phase,
    theme: question.theme,
    group: question.group,
    ask: intra && question.askIntra ? question.askIntra : question.ask,
    support: question.support,
  };
}

export function nextUnpushed(state: WorkshopState): string | null {
  const pushed = new Set(state.pushed.map((item) => item.id));
  return sequenceFor(state.track).find((id) => !pushed.has(id)) ?? null;
}

export function displayAsk(question: Question, state: WorkshopState): string {
  const pushed = state.pushed.find((item) => item.id === question.id);
  if (pushed) return pushed.ask;
  if (state.intrapreneurship && question.askIntra) return question.askIntra;
  return question.ask;
}

export function notesFor(state: WorkshopState, questionId: string): Note[] {
  return state.notes.filter((note) => note.questionId === questionId);
}

export function rotationFor(index: number): number {
  const rotations = [-1.6, 1.15, -0.7, 1.45, -1.2, 0.6, -1.5, 1.05, -0.4];
  return rotations[index % rotations.length] ?? 0;
}

export function reduce(state: WorkshopState, action: Action): WorkshopState {
  switch (action.type) {
    case "reset":
      return emptyWorkshop();
    case "load-sample":
      return sampleWorkshop();
    case "set-title":
      return { ...state, title: action.title.slice(0, 80) };
    case "set-context":
      return { ...state, context: action.context.slice(0, 140) };
    case "set-track":
      return { ...state, track: action.track };
    case "set-intra":
      return { ...state, intrapreneurship: action.value };
    case "push-question": {
      const question = byId(action.id);
      if (!question) return state;
      const already = state.pushed.some((item) => item.id === question.id);
      const pushed = already
        ? state.pushed
        : [...state.pushed, snapshot(question, state.intrapreneurship)];
      return { ...state, pushed, activeId: question.id };
    }
    case "focus": {
      if (!state.pushed.some((item) => item.id === action.id)) return state;
      return { ...state, activeId: action.id };
    }
    case "add-note": {
      const text = action.text.trim();
      if (!text) return state;
      const question = byId(action.questionId);
      if (!question) return state;
      const already = state.pushed.some((item) => item.id === question.id);
      const pushed = already
        ? state.pushed
        : [...state.pushed, snapshot(question, state.intrapreneurship)];
      const note: Note = {
        id: uid(),
        questionId: question.id,
        text: text.slice(0, 500),
        verdict: action.verdict,
        example: action.example,
      };
      return {
        ...state,
        pushed,
        activeId: question.id,
        notes: [...state.notes, note],
      };
    }
    case "edit-note": {
      const text = action.text.trim();
      if (!text) return state;
      return {
        ...state,
        notes: state.notes.map((note) =>
          note.id === action.id ? { ...note, text: text.slice(0, 500) } : note,
        ),
      };
    }
    case "set-verdict":
      return {
        ...state,
        notes: state.notes.map((note) =>
          note.id === action.id ? { ...note, verdict: action.verdict } : note,
        ),
      };
    case "delete-note":
      return { ...state, notes: state.notes.filter((note) => note.id !== action.id) };
    default:
      return state;
  }
}

export function sampleWorkshop(): WorkshopState {
  const pushed: PushedQuestion[] = [];
  const notes: Note[] = [];
  for (const id of SAMPLE_IDS) {
    const question = byId(id);
    if (!question) continue;
    pushed.push(snapshot(question, true));
    for (const fill of question.samples) {
      if (!fill.inSession) continue;
      notes.push({
        id: fill.id,
        questionId: question.id,
        text: fill.text,
        verdict: fill.verdict,
        example: fill.example,
      });
    }
  }
  return {
    title: "Clinical study approvals",
    context: "Automat-it · one customer · Aetna Health, New York",
    track: "startup",
    intrapreneurship: true,
    pushed,
    activeId: "wedge",
    notes,
    sampleLoaded: true,
    updatedAt: 0,
  };
}

export function isWorkshopState(value: unknown): value is WorkshopState {
  if (!value || typeof value !== "object") return false;
  const state = value as WorkshopState;
  return (
    (state.track === "startup" || state.track === "builder") &&
    typeof state.intrapreneurship === "boolean" &&
    Array.isArray(state.pushed) &&
    Array.isArray(state.notes) &&
    typeof state.updatedAt === "number"
  );
}

export type SummaryModel = {
  sample: boolean;
  title: string;
  meta: string;
  problem: string;
  premises: string[];
  premiseNote: string;
  approachTitle: string;
  approach: string;
  considered: string;
  assignment: string;
  success: string;
  open: string;
  prompts: string[];
  exampleFoot: string;
  sections: { theme: string; notes: Note[] }[];
};

export function buildSummary(state: WorkshopState): SummaryModel {
  const sections = state.pushed
    .filter((question) => question.id !== "wrap")
    .map((question) => ({
      theme: question.theme,
      notes: notesFor(state, question.id),
    }))
    .filter((section) => section.notes.length > 0);

  const wrapNotes = notesFor(state, "wrap");
  const heard = (id: string) =>
    notesFor(state, id)
      .map((note) => note.text)
      .join(" ");

  if (state.sampleLoaded) {
    return {
      sample: true,
      title: aetnaClose.title,
      meta: aetnaClose.meta,
      problem: aetnaClose.problem,
      premises: aetnaClose.premises,
      premiseNote: aetnaClose.premiseNote,
      approachTitle: aetnaClose.approachTitle,
      approach: aetnaClose.approach,
      considered: aetnaClose.considered,
      assignment: aetnaClose.assignment,
      success: aetnaClose.success,
      open: aetnaClose.open,
      prompts: premisePrompts,
      exampleFoot: aetnaClose.exampleFoot,
      sections,
    };
  }

  const problem = [heard("goal"), heard("demand")].filter(Boolean).join(" ");
  const wedge = heard("wedge");
  const assignment =
    wrapNotes.at(-1)?.text ??
    "Name one concrete next step the room will take before anyone writes code.";

  return {
    sample: false,
    title: state.title.trim() || "Office hours",
    meta: "Live close · clustered from the notes in the room",
    problem: problem || "Nothing captured on the goal yet. Say what this hour is actually about.",
    premises: wrapNotes.map((note) => note.text),
    premiseNote: wrapNotes.length
      ? "Read back from the wrap-up notes. Confirm each one before you leave."
      : "No premise has been pinned yet. Ask the room to agree or disagree.",
    approachTitle: wedge ? "From the wedge notes" : "No wedge yet",
    approach: wedge || "Push the narrowest wedge, and pin what the room actually picks.",
    considered: "",
    assignment,
    success: "",
    open: "",
    prompts: premisePrompts,
    exampleFoot: state.notes.some((note) => note.example)
      ? "Notes marked example data are illustrations, not a record of what the room said."
      : "",
    sections,
  };
}

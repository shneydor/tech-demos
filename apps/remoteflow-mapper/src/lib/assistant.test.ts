import { expect, test } from "bun:test";
import { approvedChanges, initialAssistant, stepAssistant, visibleDraft, type AssistantEvent } from "./assistant";

function play(...events: AssistantEvent[]) {
  let state = initialAssistant();
  let note = "";
  for (const event of events) ({ state, note } = stepAssistant(state, event));
  return { state, note };
}

const say = (...words: string[]): AssistantEvent[] => [
  { type: "dictation-start" },
  ...words.map((text): AssistantEvent => ({ type: "dictation-final", text })),
  { type: "dictation-stop" },
];

test("dictated words join with single spaces, and interim words are kept on stop", () => {
  const { state } = play(
    { type: "dictation-start" },
    { type: "dictation-final", text: " add " },
    { type: "dictation-final", text: "a toggle" },
    { type: "dictation-interim", text: "please" },
    { type: "dictation-stop" },
  );
  expect(state.draft).toBe("add a toggle please");
  expect(state.interim).toBe("");
});

test("one undo removes a whole dictation", () => {
  const { state } = play({ type: "type", text: "First." }, ...say("then", "this"), { type: "undo" });
  expect(state.draft).toBe("First.");
});

test("words after a new line undo separately", () => {
  const { state } = play(
    { type: "dictation-start" },
    { type: "dictation-final", text: "one" },
    { type: "newline" },
    { type: "dictation-final", text: "two" },
    { type: "undo" },
  );
  expect(state.draft).toBe("one\n");
});

test("undo takes back a sent prompt and restores the draft", () => {
  const { state } = play(...say("hello"), { type: "send" }, { type: "reply", to: 1 }, { type: "undo" });
  expect(state.messages).toEqual([]);
  expect(visibleDraft(state)).toBe("hello");
});

test("a reply to an undone prompt is dropped", () => {
  const { state, note } = play(...say("hello"), { type: "send" }, { type: "undo" }, { type: "reply", to: 1 });
  expect(state.messages).toEqual([]);
  expect(note).toBe("Prompt was undone");
});

test("undoing a second prompt keeps a reply to the first that arrived in between", () => {
  const { state } = play(
    ...say("one"),
    { type: "send" },
    ...say("two"),
    { type: "send" },
    { type: "reply", to: 1 },
    { type: "undo" },
  );
  expect(state.messages.map((message) => message.role)).toEqual(["user", "assistant"]);
});

test("approve applies the newest open change, and undo reopens it", () => {
  const sent = [...say("hello"), { type: "send" }, { type: "reply", to: 1 }, { type: "approve" }] as AssistantEvent[];
  expect(approvedChanges(play(...sent).state)).toHaveLength(1);
  expect(approvedChanges(play(...sent, { type: "undo" }).state)).toHaveLength(0);
  expect(play(...sent, { type: "approve" }).note).toBe("Nothing to approve");
});

test("actions with nothing to act on say so and change nothing", () => {
  for (const type of ["send", "undo", "approve"] as const) {
    const before = initialAssistant();
    const result = stepAssistant(before, { type });
    expect(result.changed).toBe(false);
    expect(result.state).toBe(before);
    expect(result.note).toStartWith("Nothing to");
  }
});

test("switch app cycles back to the assistant", () => {
  const one: AssistantEvent = { type: "switch" };
  expect(play(one).state.app).toBe("editor");
  expect(play(one, one, one).state.app).toBe("assistant");
});

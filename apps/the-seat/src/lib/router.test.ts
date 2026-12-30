import { describe, expect, test } from "bun:test";
import { readThreads } from "./notes";
import { pickChoice, route, type Route, type RouteContext } from "./router";
import { seedState } from "./seed";

const NOW = new Date(2026, 11, 30, 15, 0).getTime();
const threads = readThreads(seedState(NOW).files);
const ctx = (over: Partial<RouteContext> = {}): RouteContext => ({ threads, pending: false, canRedirect: false, ...over });
const go = (text: string, over: Partial<RouteContext> = {}) => route(text, ctx(over));

function placed(r: Route) {
  if (r.act !== "work" && r.act !== "note") throw new Error(`expected a placed route, got ${r.act}`);
  return r;
}

describe("requests become work on the right thread", () => {
  const cases: [string, string, string][] = [
    ["Find out what it costs to insulate the garden studio", "researcher", "garden-studio"],
    ["Make the bread timer ring once and then go quiet", "builder", "bread-timer"],
    ["Find a free morning next week for the studio visit", "scheduler", "garden-studio"],
    ["Draft a closing paragraph for the slow tools essay", "writer", "slow-tools-essay"],
    ["um so can you please look up flights to lisbon", "researcher", "lisbon-in-march"],
    ["I've been thinking about the studio, find out what insulation costs", "researcher", "garden-studio"],
  ];
  for (const [text, agent, thread] of cases) {
    test(text, () => {
      expect(go(text)).toMatchObject({ act: "work", agent, thread, isNew: false });
    });
  }

  test("naming a worker overrides the verb", () => {
    expect(go("Ask the writer to look into the bread timer")).toMatchObject({ act: "work", agent: "writer", thread: "bread-timer" });
  });

  test("speech without capitals or stops routes the same way", () => {
    expect(go("draft a closing paragraph for the slow tools essay")).toMatchObject({ agent: "writer", thread: "slow-tools-essay" });
  });
});

describe("new lines of thought", () => {
  test("an unknown subject starts a thread with a short slug", () => {
    const r = placed(go("Find out how heat pumps work in old houses"));
    expect(r).toMatchObject({ act: "work", isNew: true, title: "How heat pumps work in old houses" });
    expect(r.thread).toBe("how-heat-pumps-work-in-old-houses");
  });

  test("names keep their capitals", () => {
    expect(placed(go("Book a table for Friday with Sam")).title).toBe("Table for Friday with Sam");
  });

  test("one weak word in common is not enough to join a thread", () => {
    expect(placed(go("Compare winter tyres for the car")).isNew).toBe(true);
  });

  test("small talk belongs nowhere", () => {
    for (const text of ["hello", "nice day", "thank you"]) expect(go(text).act).toBe("chat");
  });

  test("'it' stays with what is in hand", () => {
    expect(go("Look into it", { inHandThread: "bread-timer" })).toMatchObject({ act: "work", thread: "bread-timer", isNew: false });
  });
});

describe("thoughts are typed with care", () => {
  const kinds: [string, string][] = [
    ["I've been thinking a good tool should be quiet by default", "hypothesis"],
    ["I wonder whether the studio needs a window", "question"],
    ["Should the bread timer show seconds?", "question"],
    ["I noticed the studio roof leaks", "observation"],
    ["I prefer short essay drafts about tools", "preference"],
    ["Let's keep the studio door where it is", "decision"],
    ["Let's add a window to the studio", "decision"],
  ];
  for (const [text, kind] of kinds) test(text, () => expect(go(text)).toMatchObject({ act: "note", kind }));

  test("a change of mind replaces an older line", () => {
    expect(go("I changed my mind, no heater in the studio")).toMatchObject({
      act: "note", kind: "decision", replaces: true, thread: "garden-studio",
    });
  });
});

describe("answers and commands", () => {
  test("where were we, in several forms", () => {
    for (const text of ["Where were we?", "so where were we", "where was I", "Catch me up", "What did I miss?"]) {
      expect(go(text).act).toBe("resume");
    }
  });

  test("yes and no only count when something is waiting", () => {
    expect(go("yes", { pending: true }).act).toBe("yes");
    expect(go("OK, go ahead", { pending: true }).act).toBe("yes");
    expect(go("ship it", { pending: true }).act).toBe("yes");
    expect(go("not now", { pending: true }).act).toBe("no");
    expect(go("yes").act).toBe("chat");
  });

  test("a new request is never taken as a yes", () => {
    expect(go("ok find out about heat pumps", { pending: true }).act).toBe("work");
  });

  test("redirects need an item that can be sent back", () => {
    expect(go("make it shorter", { canRedirect: true })).toMatchObject({ act: "redirect", note: "make it shorter" });
    expect(go("no, make it warmer", { pending: true, canRedirect: true })).toMatchObject({ act: "redirect", note: "make it warmer" });
  });

  test("show and next", () => {
    expect(go("Show me the cello")).toMatchObject({ act: "show", thread: "cello-practice" });
    expect(go("What needs me?").act).toBe("next");
  });
});

describe("choices", () => {
  const choices = ["Morning, 09:40", "Evening, 18:15"].map((label) => ({ label, decision: "", reply: "", outcome: "" }));
  const openings = ["Opening A", "Opening B"].map((label) => ({ label, decision: "", reply: "", outcome: "" }));
  test("by name, by place, and by letter", () => {
    expect(pickChoice("the evening one please", choices)).toBe(1);
    expect(pickChoice("the first one", choices)).toBe(0);
    expect(pickChoice("opening B", openings)).toBe(1);
    expect(pickChoice("go with a", openings)).toBe(0);
  });
  test("anything else picks nothing", () => {
    expect(pickChoice("yes", choices)).toBe(-1);
    expect(pickChoice("no, not the evening", choices)).toBe(-1);
    expect(pickChoice("find a carpenter", openings)).toBe(-1);
  });
});

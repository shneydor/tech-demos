import type { Choice, Effect, KnowledgeKind, Result, WorkerId } from "./types";
import { clip, endWithStop, sentenceCase, words } from "./text";

/**
 * Scripted behavior for the simulated workers. No model runs and nothing is fetched.
 * Requests that match a script get a written example. Anything else gets a stand-in
 * that shows the shape of an answer and says so.
 */
export interface Playbook {
  id: string;
  agent: WorkerId;
  /** Every group needs one of its words in the request. */
  match: string[][];
  thread?: string;
  title: string;
  /** Said before the work starts. The Seat adds "OK?". */
  propose: string;
  steps: string[];
  result: Result;
  ask?: { text: string; effect: Effect; choices: Choice[] };
  redirects: string[];
  revise: Record<string, Result>;
  learned?: { kind: KnowledgeKind; text: string };
}

export const STEP_MS = 2400;

export const PLAYBOOKS: Playbook[] = [
  {
    id: "openings",
    agent: "writer",
    match: [["opening", "openings", "start", "intro"], ["tools", "essay"]],
    thread: "slow-tools-essay",
    title: "Draft two openings for the essay",
    propose: "The Writer will draft two openings for the slow tools essay.",
    steps: ["Read the brief", "Read what is known", "Draft both", "Check the wording"],
    result: {
      title: "Two openings for the essay",
      lines: [],
      passages: [
        {
          label: "A",
          text: "The clock in my grandmother's kitchen had one job. It told the time when you looked at it. The rest of the day it left you alone.",
        },
        {
          label: "B",
          text: "Pick up a hammer and it is ready. Put it down and it is finished with you. Most of the tools I use now want to talk after I have put them down.",
        },
      ],
    },
    ask: {
      text: "Which one should the essay open with?",
      effect: "chooses",
      choices: [
        {
          label: "Opening A",
          decision: "Open the essay with the kitchen clock",
          reply: "The kitchen clock it is.",
          outcome: "The kitchen clock is now the first paragraph of the draft.",
        },
        {
          label: "Opening B",
          decision: "Open the essay with the hammer",
          reply: "The hammer it is.",
          outcome: "The hammer is now the first paragraph of the draft.",
        },
      ],
    },
    redirects: ["Shorter", "Warmer"],
    revise: {
      shorter: {
        title: "Two openings, cut down",
        lines: [],
        passages: [
          { label: "A", text: "My grandmother's clock told the time when you looked at it. Then it left you alone." },
          { label: "B", text: "Put down a hammer and it is finished with you. Few of my tools are like that now." },
        ],
      },
      warmer: {
        title: "Two openings, warmer",
        lines: [],
        passages: [
          {
            label: "A",
            text: "My grandmother never once argued with her kitchen clock. She looked up, it told her the time, and she went back to the soup.",
          },
          {
            label: "B",
            text: "My father's hammer has a dent where his thumb sat. It has waited in the same drawer for thirty years and has never asked him for anything.",
          },
        ],
      },
    },
  },
  {
    id: "closing",
    agent: "writer",
    match: [["closing", "ending", "close", "conclusion", "last"], ["essay", "tools", "paragraph"]],
    thread: "slow-tools-essay",
    title: "Draft a closing paragraph",
    propose: "The Writer will draft a closing paragraph for the slow tools essay.",
    steps: ["Read the brief", "Read both openings", "Draft the ending", "Check the wording"],
    result: {
      title: "A closing paragraph",
      lines: [],
      passages: [
        {
          label: "Draft",
          text: "Try this tonight. Put one tool down and watch what it does next. If it lights up, or counts, or calls you back, you know who is working for whom. If it does nothing at all, keep it.",
        },
      ],
    },
    ask: {
      text: "Add this to the draft?",
      effect: "chooses",
      choices: [
        {
          label: "Yes, add it",
          decision: "End the essay with the test to try tonight",
          reply: "Added.",
          outcome: "The closing paragraph is in the draft.",
        },
      ],
    },
    redirects: ["Shorter", "Softer"],
    revise: {
      shorter: {
        title: "A closing paragraph, cut down",
        lines: [],
        passages: [{ label: "Draft", text: "Put one tool down tonight and watch what it does next. If it does nothing at all, keep it." }],
      },
      softer: {
        title: "A closing paragraph, softer",
        lines: [],
        passages: [
          {
            label: "Draft",
            text: "There is a chair by my window with a book on its arm. The book has been there a week. It is exactly where I left it, and that is why I will go back to it.",
          },
        ],
      },
    },
  },
  {
    id: "insulation",
    agent: "researcher",
    match: [["insulate", "insulation", "insulating"]],
    thread: "garden-studio",
    title: "Compare ways to insulate the studio",
    propose: "The Researcher will compare the cost of insulating the garden studio three ways.",
    steps: ["Read the brief", "Compare three materials", "Check the sums", "Write it down"],
    result: {
      title: "Insulating the studio, three ways",
      lines: ["Example figures for a small shed, walls and roof, materials only."],
      table: {
        head: ["Material", "Cost", "Worth knowing"],
        rows: [
          ["Mineral wool", "€420", "Cheapest. Needs a mask and a vapor layer."],
          ["Wood fiber", "€690", "Quiet inside. Copes well with damp."],
          ["Rigid foam", "€780", "Thinnest. Keeps the most floor space."],
        ],
      },
    },
    ask: {
      text: "Which one should the plan use?",
      effect: "chooses",
      choices: [
        {
          label: "Mineral wool",
          decision: "Insulate the walls and roof with mineral wool",
          reply: "Mineral wool. The plan uses it now.",
          outcome: "The studio plan uses mineral wool.",
        },
        {
          label: "Wood fiber",
          decision: "Insulate the walls and roof with wood fiber",
          reply: "Wood fiber. The plan uses it now.",
          outcome: "The studio plan uses wood fiber.",
        },
        {
          label: "Rigid foam",
          decision: "Insulate the walls and roof with rigid foam",
          reply: "Rigid foam. The plan uses it now.",
          outcome: "The studio plan uses rigid foam.",
        },
      ],
    },
    redirects: ["Cheaper", "Only the roof"],
    revise: {
      cheaper: {
        title: "Insulating the studio for less",
        lines: ["Example figures. The cost comes down if you do the roof now and the walls next year."],
        table: {
          head: ["Material", "Roof only", "Worth knowing"],
          rows: [
            ["Mineral wool", "€160", "Offcuts would bring this down again."],
            ["Wood fiber", "€260", "Quietest under rain."],
            ["Rigid foam", "€300", "Keeps the most headroom."],
          ],
        },
      },
      "only the roof": {
        title: "Insulating the roof",
        lines: ["Example figures for the roof alone. Heat rises, so start here."],
        table: {
          head: ["Material", "Cost", "Worth knowing"],
          rows: [
            ["Mineral wool", "€160", "Needs a vapor layer under it."],
            ["Wood fiber", "€260", "Quietest under rain."],
            ["Rigid foam", "€300", "Keeps the most headroom."],
          ],
        },
      },
    },
    learned: { kind: "fact", text: "Insulating the studio costs between €420 and €780 in materials, in this example" },
  },
  {
    id: "quiet-timer",
    agent: "builder",
    match: [["timer"], ["ring", "rings", "quiet", "alarm", "sound", "once"]],
    thread: "bread-timer",
    title: "Make the timer ring once",
    propose: "The Builder will change the bread timer so it rings once, then goes quiet.",
    steps: ["Start a branch", "Change the ring", "Run the tests", "Write it down"],
    result: {
      title: "The timer rings once",
      lines: [
        "It rings for two seconds, then the screen stays lit until you touch it.",
        "The old alarm is still there as a setting, turned off.",
        "All 14 example tests pass.",
      ],
    },
    ask: {
      text: "Ship it to the live page?",
      effect: "publishes",
      choices: [
        {
          label: "Yes, ship it",
          decision: "The timer rings once, then stays quiet",
          reply: "Shipped.",
          outcome: "The quiet timer is live, in this simulation.",
        },
      ],
    },
    redirects: ["Softer ring", "Ring twice"],
    revise: {
      "softer ring": {
        title: "The timer rings once, softly",
        lines: ["The ring fades in over a second and stops.", "The screen stays lit until you touch it.", "All 14 example tests pass."],
      },
      "ring twice": {
        title: "The timer rings twice",
        lines: ["Two short rings, ten seconds apart. Then it stays quiet.", "All 15 example tests pass."],
      },
    },
    learned: { kind: "fact", text: "The new ring lasts two seconds and passes its tests" },
  },
  {
    id: "studio-visit",
    agent: "scheduler",
    match: [["visit", "carpenter"]],
    thread: "garden-studio",
    title: "Find a morning for the studio visit",
    propose: "The Scheduler will look for a free morning next week for the studio visit.",
    steps: ["Read the calendar", "Match free mornings", "Hold two of them"],
    result: {
      title: "Two free mornings",
      lines: ["Example calendar. Both leave an hour before your next call."],
      table: {
        head: ["Day", "Time", "Around it"],
        rows: [
          ["Tuesday", "09:30", "Nothing until 11:30"],
          ["Thursday", "10:00", "Clear all morning"],
        ],
      },
    },
    ask: {
      text: "Which one should I send to the carpenter?",
      effect: "sends",
      choices: [
        {
          label: "Tuesday 09:30",
          decision: "The carpenter visits on Tuesday at 09:30",
          reply: "Tuesday at half past nine. The invite is on its way.",
          outcome: "Invite for Tuesday sent, in this simulation.",
        },
        {
          label: "Thursday 10:00",
          decision: "The carpenter visits on Thursday at 10:00",
          reply: "Thursday at ten. The invite is on its way.",
          outcome: "Invite for Thursday sent, in this simulation.",
        },
      ],
    },
    redirects: ["Afternoons instead"],
    revise: {
      "afternoons instead": {
        title: "Two free afternoons",
        lines: ["Example calendar. The same two days work after lunch, so the choices below keep their days."],
        table: {
          head: ["Day", "Time", "Around it"],
          rows: [
            ["Tuesday", "14:00", "Nothing after it"],
            ["Thursday", "15:30", "A call at 13:00"],
          ],
        },
      },
    },
  },
  {
    id: "small-screen",
    agent: "builder",
    match: [["timer"], ["small", "phone", "mobile"]],
    thread: "bread-timer",
    title: "Check the timer on a small screen",
    propose: "The Builder will check the bread timer on a small screen.",
    steps: ["Open the page", "Try three phone sizes", "Fix the start button", "Run the tests", "Write it down"],
    result: {
      title: "The timer fits a small screen",
      lines: ["The start button was cut off on narrow phones. It fits now.", "All 14 example tests pass."],
    },
    redirects: ["Bigger numbers"],
    revise: {
      "bigger numbers": {
        title: "The timer fits, with bigger numbers",
        lines: ["The time left now fills the width of the screen.", "All 14 example tests pass."],
      },
    },
    learned: { kind: "fact", text: "The start button fits on narrow phones now" },
  },
  {
    id: "flights",
    agent: "scheduler",
    match: [["flight", "flights", "fly"]],
    thread: "lisbon-in-march",
    title: "Find a flight to Lisbon",
    propose: "The Scheduler will look for flights to Lisbon.",
    steps: ["Read the brief", "Compare flights", "Hold a fare"],
    result: {
      title: "Two flights on the Thursday",
      lines: ["Example fares. Both are held until this evening."],
      table: {
        head: ["Leaves", "Lands", "Fare"],
        rows: [
          ["09:40", "12:25", "€118"],
          ["18:15", "21:00", "€94"],
        ],
      },
    },
    ask: {
      text: "Which flight should I book?",
      effect: "spends",
      choices: [
        {
          label: "Morning, 09:40",
          decision: "Fly to Lisbon on the Thursday morning flight",
          reply: "The morning flight. Booked.",
          outcome: "The 09:40 is booked, in this simulation.",
        },
        {
          label: "Evening, 18:15",
          decision: "Fly to Lisbon on the Thursday evening flight",
          reply: "The evening flight. Booked.",
          outcome: "The 18:15 is booked, in this simulation.",
        },
      ],
    },
    redirects: ["Try Friday"],
    revise: {
      "try friday": {
        title: "The same two flights on Friday",
        lines: ["Example fares. The times are the same on Friday, and the fares are lower."],
        table: {
          head: ["Leaves", "Lands", "Fare"],
          rows: [
            ["09:40", "12:25", "€101"],
            ["18:15", "21:00", "€82"],
          ],
        },
      },
    },
  },
];

const GENERIC: Record<WorkerId, { name: string; steps: string[]; shape: (topic: string) => string[] }> = {
  researcher: {
    name: "Researcher",
    steps: ["Read the brief", "Look at what is known", "Compare the options", "Write it down"],
    shape: (topic) => [
      `A working Researcher would put what it found on “${topic}” here, with a source for each line.`,
      "Two questions would come back with it: what would change your mind, and how sure do you need to be?",
    ],
  },
  writer: {
    name: "Writer",
    steps: ["Read the brief", "Read what is known", "Write a draft", "Check the wording"],
    shape: (topic) => [
      `A working Writer would put a draft of “${topic}” here, short enough to read from the chair.`,
      "You could send it back with a word or two, such as shorter or warmer.",
    ],
  },
  builder: {
    name: "Builder",
    steps: ["Start a branch", "Make the change", "Run the tests", "Write it down"],
    shape: (topic) => [
      `A working Builder would show what changed for “${topic}” here, and whether the tests passed.`,
      "It would stop and ask before anything went live.",
    ],
  },
  scheduler: {
    name: "Scheduler",
    steps: ["Read the calendar", "Match the free times", "Hold the best one"],
    shape: (topic) => [
      `A working Scheduler would put two or three times for “${topic}” here.`,
      "It would stop and ask before it sent anything to anyone.",
    ],
  },
};

export function findPlaybook(agent: WorkerId, request: string, thread: string): Playbook {
  const said = new Set(words(request));
  const scripted = PLAYBOOKS.find(
    (p) => p.agent === agent && (!p.thread || p.thread === thread) && p.match.every((group) => group.some((w) => said.has(w))),
  );
  return scripted ?? genericPlaybook(agent, request);
}

export function playbookById(id: string, agent: WorkerId, request: string): Playbook {
  return PLAYBOOKS.find((p) => p.id === id) ?? genericPlaybook(agent, request);
}

function genericPlaybook(agent: WorkerId, request: string): Playbook {
  const g = GENERIC[agent];
  const topic = clip(sentenceCase(request).replace(/[.?!]+$/, ""), 90);
  return {
    id: `generic-${agent}`,
    agent,
    match: [],
    title: topic,
    propose: `The ${g.name} will take this on: “${topic}”.`,
    steps: g.steps,
    result: { title: topic, lines: g.shape(topic), standIn: true },
    redirects: ["Shorter", "Go deeper"],
    revise: {},
  };
}

export function reviseResult(playbook: Playbook, note: string): Result {
  const key = words(note).join(" ").replace(/^(make (it|that|them)|try) /, "");
  const scripted = playbook.revise[key] ?? playbook.revise[words(note).join(" ")];
  if (scripted) return scripted;
  return {
    ...playbook.result,
    title: `${playbook.result.title}, second pass`,
    lines: [
      `Your note went with it: “${endWithStop(sentenceCase(clip(note, 80)))}”`,
      "This is a stand-in. The scripted agents have no rewrite for that note.",
      ...playbook.result.lines,
    ],
    standIn: true,
  };
}

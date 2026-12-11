/**
 * Office-hours question bank.
 * Fills with example: false are the live Aetna session (through the status-quo question).
 * Later fills are invented so the rest of the hour can be demoed. They are not claims about Aetna.
 */

export type Verdict = "strong" | "push" | "flag";

export type Track = "startup" | "builder";

export type GroupId = "opening" | "startup" | "builder" | "wrap";

export type SampleFill = {
  id: string;
  label: string;
  text: string;
  verdict: Verdict;
  example: boolean;
  /** Included when "Load Aetna sample session" builds the board. */
  inSession: boolean;
};

export type Question = {
  id: string;
  phase: string;
  theme: string;
  group: GroupId;
  ask: string;
  /** Pushed instead of `ask` when the intrapreneurship reframe is on. */
  askIntra?: string;
  support?: string;
  callout?: string;
  /** Default the example-data mark when the Aetna sample is loaded. */
  exampleAnswers: boolean;
  coaching: string[];
  pushbacks: string[];
  redFlags: string[];
  samples: SampleFill[];
};

export const verdictMeta: Record<Verdict, { label: string; hint: string }> = {
  strong: { label: "Strong", hint: "Specific and evidenced" },
  push: { label: "Needs a push", hint: "Vague, or still comfortable" },
  flag: { label: "Red flag", hint: "A pattern that usually kills it" },
};

export const principles = [
  "One question at a time. Never batch. Stop after you push one.",
  "Specificity is the only currency. A category is not a customer.",
  "Interest is not demand. Love, waitlists, and “that's interesting” do not count.",
  "Push once, then push again. The first answer is the polished one.",
  "Take a position, and say what evidence would change it.",
  "End with one assignment: a concrete action, not a strategy.",
];

export const neverSay = [
  "“That's an interesting approach.” Take a position instead.",
  "“There are many ways to think about this.” Pick one.",
  "“You might want to consider…” Say “This is wrong because…” or “This works because…”",
  "“That could work.” Say whether it will, on the evidence in the room.",
  "“I can see why you'd think that.” If it's wrong, say why.",
];

export const premisePrompts = [
  "Is this the right problem? Would a different framing be dramatically simpler?",
  "What happens if we do nothing? Real pain, or a hypothetical one?",
  "What already partially solves this — a spreadsheet, a mailbox, a team?",
  "Startup mode: does the diagnostic evidence actually support this direction?",
];

export const groups: { id: GroupId; label: string; hint: string }[] = [
  {
    id: "opening",
    label: "Goal / Opening",
    hint: "The fork. This answer picks the mode.",
  },
  {
    id: "startup",
    label: "Six forcing questions",
    hint: "Startup and intrapreneurship. One at a time, until the answer is specific and uncomfortable.",
  },
  {
    id: "builder",
    label: "Builder",
    hint: "Hackathon, open source, research, learning, having fun. Generative, still one at a time.",
  },
  {
    id: "wrap",
    label: "Wrap-up / Premises / Summary",
    hint: "Premises before solutions. Then approaches. Then one assignment.",
  },
];

export const startupSequence = [
  "goal",
  "demand",
  "status",
  "who",
  "wedge",
  "observation",
  "future",
  "wrap",
];

export const builderSequence = ["goal", "coolest", "show", "fastest", "closest", "tenx", "wrap"];

export const questions: Question[] = [
  {
    id: "goal",
    phase: "Opening",
    theme: "Goal",
    group: "opening",
    exampleAnswers: false,
    ask: "Before we dig in, what's your goal with this?",
    support:
      "Building a startup. Intrapreneurship — an internal project that needs to ship. Hackathon or demo. Open source or research. Learning. Having fun.",
    coaching: [
      "This is a real question, not a formality. The answer decides the rest of the hour.",
      "Startup and intrapreneurship use the diagnostic. Hackathon, open source, research, learning, and fun use builder mode.",
      "If they pitch the product instead of naming the goal, stop and make them pick.",
    ],
    pushbacks: [
      "You described a product. I asked for the goal. Which one is it: startup, intrapreneurship, hackathon, open source, learning, or fun?",
      "Intrapreneurship is startup mode. I am not here to design the platform.",
    ],
    redFlags: ["A feature list with no named goal.", "“We should just start building.”"],
    samples: [
      {
        id: "goal-session",
        label: "Intrapreneurship, one customer, three jobs",
        verdict: "strong",
        example: false,
        inSession: true,
        text: "Intrapreneurship at Automat-it. One customer. Automate clinical study approvals: read the study documents, confirm every city and state has approved, send tailored verification emails, and profile and recruit more than 100 in-network doctors. Each manual step is 2 to 5 hours at $500 an hour.",
      },
    ],
  },
  {
    id: "demand",
    phase: "Q1 · Demand reality",
    theme: "Demand",
    group: "startup",
    exampleAnswers: false,
    ask: "What's the strongest evidence someone actually wants this — not that they find it interesting, not a waitlist — but would be genuinely upset if it disappeared tomorrow?",
    coaching: [
      "Push until you hear behavior: someone paying, expanding usage, or building their work around it.",
      "Interest is not demand. A person “who will work with us” is access. Nobody has paid.",
      "Clinical operations or medical affairs usually own study approval. Marketing can be enthusiastic and still unable to get a city to sign.",
    ],
    pushbacks: [
      "“Agreed” is not demand. Nobody has paid. Nobody has moved a study onto this. Interest is free.",
      "A Chief Marketing MD does not own clinical study approvals. Who gets fired if a study sits unsigned?",
    ],
    redFlags: [
      "“People say it's interesting.”",
      "A waitlist, or “VCs are excited about the space.”",
      "A sponsor in the wrong function and no operator in the room.",
    ],
    samples: [
      {
        id: "demand-sponsor",
        label: "Aetna NY, marketing MD, funding blocked",
        verdict: "push",
        example: false,
        inSession: true,
        text: "Aetna Health, New York. The sponsor who agreed is the Chief Marketing MD. They agreed to a real person on their side. Why now: governance and clinical study delays are holding up funding for new projects.",
      },
      {
        id: "demand-flag",
        label: "No clinical owner, no payment",
        verdict: "flag",
        example: false,
        inSession: true,
        text: "That's the whole commitment. No clinical operations or medical affairs owner in the conversation. No one has paid. No one has moved a study.",
      },
    ],
  },
  {
    id: "status",
    phase: "Q2 · Status quo",
    theme: "Status quo",
    group: "startup",
    exampleAnswers: true,
    callout:
      "The live Aetna session stopped when this question was asked. Anything you pin as the answer, including the quick fill, is example data — not a claim about Aetna.",
    ask: "What are they doing right now to get a study approved, even badly? Who does the work today, what does it cost per study, and how many studies a year?",
    coaching: [
      "The status quo is the competitor. Not another firm. The spreadsheet, the mailbox, the side channel.",
      "Push for a workflow, hours, and dollars. What happens when the person who owns the sheet is out?",
      "“Nothing exists” is a red flag. If no one is doing anything, the problem probably isn't painful enough.",
    ],
    pushbacks: [
      "“Nothing exists” would mean it isn't painful. What are they actually doing on a Tuesday?",
      "“A dozen a year” is a round number. What would change my mind is last year's tracker: a row count, and how many sat longer than two weeks.",
    ],
    redFlags: ["“There's no solution.”", "A round number with no source."],
    samples: [
      {
        id: "status-example",
        label: "Spreadsheet, Outlook, about $1–2.5k a pass",
        verdict: "strong",
        example: true,
        inSession: true,
        text: "Example: a coordinator and a medical-affairs associate do it by hand. Protocol PDF, site list, a city-and-state spreadsheet, then Outlook. About $1,000 to $2,500 a pass, three passes a study, on the order of a dozen studies a year. If the person who owns the sheet is out, the row sits.",
      },
    ],
  },
  {
    id: "who",
    phase: "Q3 · Desperate specificity",
    theme: "Who exactly",
    group: "startup",
    exampleAnswers: true,
    ask: "Name the actual human who needs this most. What's their title? What gets them promoted? What gets them fired? What keeps them up at night?",
    support: "You can't email a category. Aetna is not a person.",
    coaching: [
      "Push until you hear a name, a role, and a consequence.",
      "Do not invent a person the room did not name. A missing name is an honest answer, and it is still a gap.",
    ],
    pushbacks: [
      "“Healthcare enterprises” is not a person. “Marketing teams” is not a person. Name the human.",
      "A job description cannot be put on an invite. Who would actually sit in the working session?",
    ],
    redFlags: ["Category-level answers.", "Inventing a name to make the note look done."],
    samples: [
      {
        id: "who-example",
        label: "A role, not a name",
        verdict: "push",
        example: true,
        inSession: true,
        text: "Example: the only person we can name is the Chief Marketing MD, and that title is the problem. The hours sound like a clinical operations coordinator — promoted if studies start on time, in trouble if a window slips. We do not have their name. Do not invent one.",
      },
    ],
  },
  {
    id: "wedge",
    phase: "Q4 · Narrowest wedge",
    theme: "Narrowest wedge",
    group: "startup",
    exampleAnswers: true,
    ask: "What's the smallest possible version of this that someone would pay real money for this week — not after you build the platform?",
    askIntra:
      "What's the smallest demo that gets your sponsor to greenlight? One workflow. Days, not the platform.",
    coaching: [
      "With the intrapreneurship reframe on, this is a greenlight demo, not a stranger paying this week.",
      "Narrow beats wide. One feature, one workflow, something that could ship in days.",
      "If no smaller version is useful, the value isn't clear yet.",
    ],
    pushbacks: [
      "That's a red flag. If no smaller version is useful, you don't have a wedge. What's the one thing they'd use this week?",
      "Recruiting more than 100 doctors is a second product taped onto a checklist.",
    ],
    redFlags: [
      "“We need the full platform before anyone can really use it.”",
      "Three jobs bundled so a slice “won't look serious.”",
    ],
    samples: [
      {
        id: "wedge-flag",
        label: "Nothing smaller than the full platform",
        verdict: "flag",
        example: true,
        inSession: true,
        text: "Example: the whole thing. Documents, every city and state, the emails, and the hundred doctors. A slice will not look serious in that room.",
      },
      {
        id: "wedge-grid",
        label: "One study, the grid, draft emails",
        verdict: "strong",
        example: true,
        inSession: true,
        text: "Example: the grid. One study packet in, every city and state on a page, draft verification emails for the gaps. Doctor recruiting stays out until they use this instead of the spreadsheet.",
      },
    ],
  },
  {
    id: "observation",
    phase: "Q5 · Observation & surprise",
    theme: "Observation",
    group: "startup",
    exampleAnswers: true,
    ask: "Have you actually sat down and watched someone do this without helping them? What did they do that surprised you?",
    coaching: [
      "Watch, don't demo. A guided walkthrough teaches you nothing about real usage.",
      "Push until you hear a specific surprise that contradicted the pitch.",
      "The gold is someone doing a thing the product wasn't designed for. That's often the real product.",
    ],
    pushbacks: [
      "A survey is not watching. A demo call is you talking. Did you sit behind someone and stay quiet?",
      "“Nothing surprising” means you haven't looked. I will not invent a surprise you didn't see.",
    ],
    redFlags: ["“We sent a survey.”", "“We did some demo calls.”", "“It's going as expected.”"],
    samples: [
      {
        id: "observation-example",
        label: "Never watched the work",
        verdict: "flag",
        example: true,
        inSession: false,
        text: "Example: we haven't. It was a conversation with the Chief Marketing MD. He described the process. We never saw the spreadsheet move.",
      },
    ],
  },
  {
    id: "future",
    phase: "Q6 · Future fit",
    theme: "Future fit",
    group: "startup",
    exampleAnswers: true,
    ask: "If the world looks meaningfully different in 3 years — and it will — does your product become more essential, or less?",
    askIntra:
      "Does this survive a reorg? If study-start is folded, outsourced, or moved under a different officer, does this get more essential, or does it strand on today's sponsor?",
    coaching: [
      "Growth rate is not a vision. Every competitor can cite the same stat.",
      "Intrapreneurship reframe: survival is about the workflow, not the sponsor's relationship.",
      "Push until you hear a specific claim about how their world changes and why that makes this more essential.",
    ],
    pushbacks: [
      "“The market is growing 20% a year” is not a thesis. What's yours?",
      "If this only works through the marketing MD's relationship, a reorg kills it. Say that out loud.",
    ],
    redFlags: [
      "A market-growth stat offered as the vision.",
      "The tool dies when today's sponsor changes jobs.",
    ],
    samples: [
      {
        id: "future-example",
        label: "Lives on the grid, dies if a CRO takes it",
        verdict: "strong",
        example: true,
        inSession: false,
        text: "Example: more essential if the packet stays the source of truth and the work stays manual. It dies if they hand study-start to an outside CRO or an internal team that already has a system. It should not die just because the Chief Marketing MD moves.",
      },
    ],
  },
  {
    id: "coolest",
    phase: "Builder · Delight",
    theme: "Coolest version",
    group: "builder",
    exampleAnswers: false,
    ask: "What's the coolest version of this? What would make it genuinely delightful?",
    coaching: [
      "Delight is the currency. Help them find the version that makes someone say whoa.",
      "Explore the weird idea before you optimize. Polish later.",
    ],
    pushbacks: [
      "The sensible version can wait. What would make you want to show this to someone tonight?",
    ],
    redFlags: ["Starting from the architecture diagram.", "Sanding the edges off before anything exists."],
    samples: [
      {
        id: "coolest-example",
        label: "Prompt: name the whoa",
        verdict: "push",
        example: true,
        inSession: false,
        text: "Example fill, not a customer fact: one sentence on the version that makes someone say whoa. Replace this with what the room actually says.",
      },
    ],
  },
  {
    id: "show",
    phase: "Builder · Audience",
    theme: "Who you'd show",
    group: "builder",
    exampleAnswers: false,
    ask: "Who would you show this to first, and what would make them say whoa?",
    coaching: [
      "A specific person, not a persona. The best side projects solve your own problem — if that's true, trust it.",
    ],
    pushbacks: ["“Developers” is a category. Who is the first human you would actually send this to?"],
    redFlags: ["A market segment instead of a person."],
    samples: [
      {
        id: "show-example",
        label: "Prompt: name the person",
        verdict: "push",
        example: true,
        inSession: false,
        text: "Example fill, not a customer fact: name the person you'd send this to, and the one reaction you want. Replace this with the room.",
      },
    ],
  },
  {
    id: "fastest",
    phase: "Builder · Ship",
    theme: "Fastest path",
    group: "builder",
    exampleAnswers: false,
    ask: "What's the fastest path to something you can actually use or share?",
    coaching: [
      "Ship something you can show. The best version of anything is the one that exists.",
      "End in build steps, not business-validation tasks.",
    ],
    pushbacks: ["What's the version you could put in someone's hands this week, even if it's embarrassing?"],
    redFlags: ["Waiting until it's complete before anyone sees it."],
    samples: [
      {
        id: "fastest-example",
        label: "Prompt: this week",
        verdict: "strong",
        example: true,
        inSession: false,
        text: "Example fill, not a customer fact: the smallest thing you could hand someone this week. Replace this with the room.",
      },
    ],
  },
  {
    id: "closest",
    phase: "Builder · Difference",
    theme: "Closest thing",
    group: "builder",
    exampleAnswers: false,
    ask: "What existing thing is closest to this, and how is yours different?",
    coaching: ["If they can't name a neighbor, they haven't looked. Difference should be something you can point at."],
    pushbacks: ["“Nothing like this exists” is almost never true. What's the closest thing, even if it's bad?"],
    redFlags: ["A claim of uniqueness with no neighbor named."],
    samples: [
      {
        id: "closest-example",
        label: "Prompt: name the neighbor",
        verdict: "push",
        example: true,
        inSession: false,
        text: "Example fill, not a customer fact: the closest existing thing, and the one difference that matters. Replace this with the room.",
      },
    ],
  },
  {
    id: "tenx",
    phase: "Builder · 10x",
    theme: "Unlimited time",
    group: "builder",
    exampleAnswers: false,
    ask: "What would you add if you had unlimited time? What's the 10x version?",
    coaching: [
      "Let them say the big version out loud, then bring them back to the thing they can ship.",
      "If the vibe shifts to “this could be a company,” move to startup mode.",
    ],
    pushbacks: ["Keep that. Now: which piece of it would you build first if you had a weekend?"],
    redFlags: ["The 10x version is the only version they're willing to start."],
    samples: [
      {
        id: "tenx-example",
        label: "Prompt: the 10x, then the weekend",
        verdict: "push",
        example: true,
        inSession: false,
        text: "Example fill, not a customer fact: the 10x version in one sentence, and the piece you'd build first. Replace this with the room.",
      },
    ],
  },
  {
    id: "wrap",
    phase: "Wrap-up",
    theme: "Premises",
    group: "wrap",
    exampleAnswers: false,
    ask: "Premises, then the close. Agree or disagree with each one. If you disagree, we revise. We do not design past a premise the room rejects.",
    support: premisePrompts.join(" "),
    coaching: [
      "Phase 3 before any solution. Output premises as statements the room must agree with.",
      "Phase 4 is mandatory: at least two approaches. One minimal, one the ideal architecture. Recommend one, and wait for their pick.",
      "The assignment is one concrete action in the real world. Not a strategy.",
    ],
    pushbacks: [
      "We don't have agreement on the premises. I'm not offering approaches yet.",
      "Pick an approach. I won't pick it and then start building.",
    ],
    redFlags: ["Skipping straight to a solution.", "A strategy slide where an assignment should be."],
    samples: [
      {
        id: "wrap-example",
        label: "Premises agreed — a demo, not a platform",
        verdict: "strong",
        example: true,
        inSession: false,
        text: "Example: agree on all three. Doctors stay out of the first demo. Demand isn't shown beyond the sponsor. The one-study grid is what goes in front of them.",
      },
    ],
  },
];

export function byId(id: string): Question | undefined {
  return questions.find((question) => question.id === id);
}

export function sequenceFor(track: Track): string[] {
  return track === "builder" ? builderSequence : startupSequence;
}

export const aetnaClose = {
  title: "Clinical study approval grid",
  meta: "Sample close · Startup mode · Intrapreneurship · Aetna Health, New York",
  problem:
    "Confirming every city and state, then emailing those approvers, is quoted at 2–5 hours a step at $500 an hour. Recruiting more than 100 doctors is a second product. The account is Aetna Health, New York. The sponsor is the Chief Marketing MD. Clinical operations or medical affairs usually own this, and they are not in the room. They agreed to put a real person on their side. The urgency they named: study delays are holding up funding.",
  premises: [
    "Demo the city-and-state check and the verification emails. Leave doctor recruiting out.",
    "Demand is unproven: a marketing sponsor and a promised person. No clinical owner, no watched workflow.",
    "The hours, and the delays the sponsor says are holding up funding, justify one study. They do not justify a platform.",
  ],
  premiseNote: "These three were agreed only in the example continuation. They are not a record of the live session.",
  approachTitle: "A — Approval grid",
  approach:
    "One study packet. Every city and state marked approved, missing, or stale. Draft verification emails for the gaps. Effort S, risk low. The evidence supports a greenlight demo and does not support a system of record.",
  considered:
    "Also on the table: B, a mailbox copilot that needs IT and a clinical owner, neither of which you have. C, a study-start system of record — the long-term shape, and the wrong first build.",
  assignment:
    "Book a working session with the person Aetna assigns. They open one recent study. Leave the city-and-state grid and the draft emails for the gaps. No platform. No recruiting demo.",
  success: "You can tell it worked if they edit or forward those drafts instead of going back to the spreadsheet.",
  open: "If they will not look unless the hundred doctors are in the demo, A is the wrong wedge and the premises reopen.",
  exampleFoot:
    "Mockup. The live session stopped at the status-quo question. The workaround, the unnamed operator, the wedge, and the choice of approach A are example data. They are not claims about Aetna.",
};

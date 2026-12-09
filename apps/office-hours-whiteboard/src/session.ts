/**
 * Scripted office hours.
 * Beats with example: false are the live session (through the status-quo question).
 * Later customer answers are invented so the rest of the skill can be shown.
 * They must stay marked example — they are not claims about Aetna.
 */

export type Verdict = "strong" | "push" | "flag";

export type Block = {
  kind: "p";
  text: string;
  lead?: string;
  /** The single question this turn is waiting on. */
  ask?: boolean;
};

export type NoteSpec = {
  theme: string;
  summary: string;
  verdict: Verdict;
};

export type Beat = {
  id: string;
  /** Phase label on the partner turn that closes this beat. */
  phase: string;
  customer: {
    blocks: Block[];
    example: boolean;
    note: NoteSpec;
  } | null;
  partner: Block[];
  /** The live session ended on this partner question. */
  liveSessionEnds?: boolean;
};

export const verdictLabel: Record<Verdict, string> = {
  strong: "Strong",
  push: "Needs a push",
  flag: "Red flag",
};

export const rotations = [-1.5, 1.2, -0.8, 1.4, -1.1, 0.7, -1.6, 1.05, -0.45, 1.35, -1.15];

export function rotationFor(index: number): number {
  return rotations[index % rotations.length] ?? 0;
}

export const beats: Beat[] = [
  {
    id: "goal-ask",
    phase: "Goal",
    customer: null,
    partner: [
      {
        kind: "p",
        text: "Before we dig in, what's your goal with this?",
      },
      {
        kind: "p",
        text: "Building a startup. Intrapreneurship — an internal project that needs to ship. Hackathon or demo. Open source or research. Learning. Having fun.",
      },
      {
        kind: "p",
        text: "This is the fork. Startup and intrapreneurship get a diagnostic. Everything else gets a design partner. Pick one.",
      },
    ],
  },
  {
    id: "goal",
    phase: "Q1 · Demand",
    customer: {
      example: false,
      note: {
        theme: "Goal",
        summary: "Approvals, emails, and 100+ doctors. 2–5 hours at $500 a step.",
        verdict: "strong",
      },
      blocks: [
        {
          kind: "p",
          text: "Intrapreneurship. I'm at Automat-it. The goal is a solution for one customer.",
        },
        {
          kind: "p",
          text: "Automate clinical study approvals. Read the study documents, confirm every city and state has approved, send tailored verification emails to the approvers, and profile and recruit more than 100 in-network doctors to take part and validate the study.",
        },
        {
          kind: "p",
          text: "Today each of those manual steps takes 2 to 5 hours, at $500 an hour.",
        },
      ],
    },
    partner: [
      {
        kind: "p",
        text: "Intrapreneurship. That is startup mode. Stage: pre-product. No users. One account you want to win. I am not here to design the platform.",
      },
      {
        kind: "p",
        text: "You priced the labor: 2 to 5 hours at $500 an hour, per step. That is a cost. A cost is not someone who would be upset if this disappeared. And you bundled three jobs. Confirming a city has approved is not the same product as recruiting a hundred doctors.",
      },
      {
        kind: "p",
        text: "What's the strongest evidence someone actually wants this — not that they find it interesting, that they would be genuinely upset if it disappeared tomorrow?",
      },
    ],
  },
  {
    id: "demand",
    phase: "Q1 · Push",
    customer: {
      example: false,
      note: {
        theme: "Demand",
        summary: "Aetna NY. Marketing MD will staff a person. Funding is blocked.",
        verdict: "push",
      },
      blocks: [
        {
          kind: "p",
          text: "Aetna Health, New York. The sponsor who agreed is the Chief Marketing MD. What they agreed to is a real person from their side who will work with us.",
        },
        {
          kind: "p",
          text: "Why now: governance and clinical study delays are holding up funding for new projects.",
        },
      ],
    },
    partner: [
      {
        kind: "p",
        text: "“Agreed” is not demand. A person who will work with you is access. Nobody has paid. Nobody has moved a study onto this. Interest is free.",
      },
      {
        kind: "p",
        text: "And the sponsor is the wrong function. A Chief Marketing MD does not own clinical study approvals. Clinical operations or medical affairs does. Marketing can be enthusiastic and still be unable to get a city or a state to sign.",
      },
      {
        kind: "p",
        text: "Who actually burns those hours? Is this MD the one who gets fired if a study sits unsigned — or did marketing say yes because the sentence sounded like a program?",
      },
    ],
  },
  {
    id: "demand-push",
    phase: "Q2 · Status quo",
    liveSessionEnds: true,
    customer: {
      example: false,
      note: {
        theme: "Demand",
        summary: "Warm intro only. Marketing sponsor, no clinical owner, no payment, no behavior.",
        verdict: "flag",
      },
      blocks: [
        {
          kind: "p",
          text: "That's what we have. The Chief Marketing MD is the sponsor. The commitment is a real person on their side. The urgency they named is funding: those delays are holding up new projects.",
        },
        {
          kind: "p",
          text: "There is no clinical operations or medical affairs owner in the conversation yet.",
        },
      ],
    },
    partner: [
      {
        kind: "p",
        text: "Position: this is a warm intro. Evidence that would change it is a clinical operations or medical affairs lead who can point at the last study that slipped and say what the slip cost. You don't have that person.",
      },
      {
        kind: "p",
        text: "The status quo is the competitor. Not another firm.",
      },
      {
        kind: "p",
        text: "What are they doing right now to get a study approved, even badly? Who does the work today, what does it cost per study, and how many studies a year?",
      },
    ],
  },
  {
    id: "status-quo",
    phase: "Q3 · Who exactly",
    customer: {
      example: true,
      note: {
        theme: "Status quo",
        summary: "Example: spreadsheet and Outlook. About $1–2.5k a pass.",
        verdict: "strong",
      },
      blocks: [
        {
          kind: "p",
          text: "A coordinator and a medical-affairs associate do it by hand. A protocol PDF, a site list, and a city-and-state tracker in a shared spreadsheet, then Outlook for the approvers.",
        },
        {
          kind: "p",
          text: "Three passes per study: confirm every city and state, send the verification emails, then profile and recruit the doctors. At the rate above, one pass is about $1,000 to $2,500. A full study is three passes. On the order of a dozen studies a year. If the person who owns the sheet is out, the row sits.",
        },
      ],
    },
    partner: [
      {
        kind: "p",
        text: "A spreadsheet and a mailbox. That is a real competitor. “Nothing exists” would have been a red flag. You didn't say that.",
      },
      {
        kind: "p",
        text: "I don't believe “a dozen a year.” It is a round number. What would change my mind is last year's tracker: a row count, and how many rows sat longer than two weeks. We don't have it.",
      },
      {
        kind: "p",
        ask: true,
        text: "Name the actual human who needs this most. Title. What gets them promoted. What gets them fired. What keeps them up. Aetna is not a person. You can't email a category.",
      },
    ],
  },
  {
    id: "who",
    phase: "Q4 · Narrowest wedge",
    customer: {
      example: true,
      note: {
        theme: "Who exactly",
        summary: "Example: a role, not a name. Only the marketing MD is named.",
        verdict: "push",
      },
      blocks: [
        {
          kind: "p",
          text: "The only person the session can name is the Chief Marketing MD, and that title is the problem. The hours sound like a clinical operations coordinator's: promoted if studies start on time, in trouble if a window slips and the next project's funding waits.",
        },
        {
          kind: "p",
          text: "We do not have their name. I should not invent one.",
        },
      ],
    },
    partner: [
      {
        kind: "p",
        text: "You didn't invent a person. A missing name is an honest answer. It is still a gap. “Clinical operations coordinator” is a job description, and a job description cannot be put on an invite.",
      },
      {
        kind: "p",
        text: "This is intrapreneurship, so the question is not what a stranger would pay this week. What's the smallest demo that gets the sponsor to greenlight? One workflow. Days, not the platform.",
      },
    ],
  },
  {
    id: "wedge-wide",
    phase: "Q4 · Push",
    customer: {
      example: true,
      note: {
        theme: "Narrowest wedge",
        summary: "Example: nothing smaller than the full platform will look serious.",
        verdict: "flag",
      },
      blocks: [
        {
          kind: "p",
          text: "The whole thing. Documents, every city and state, the emails, and the hundred doctors. A slice will not look serious in that room.",
        },
      ],
    },
    partner: [
      {
        kind: "p",
        text: "That's a red flag. If no smaller version is useful, the value isn't clear yet. Recruiting more than 100 doctors is a second product taped onto a checklist.",
      },
      {
        kind: "p",
        text: "The greenlight demo is one study packet, a grid of every city and state — approved, missing, or stale — and draft verification emails for the gaps. No recruiting. If they won't use the grid, they were not going to fund the platform.",
      },
      {
        kind: "p",
        text: "Is the grid the demo, or do you still need all three in the room?",
      },
    ],
  },
  {
    id: "wedge",
    phase: "Q5 · Observation",
    customer: {
      example: true,
      note: {
        theme: "Narrowest wedge",
        summary: "Example: one study, the city/state grid, draft emails. Doctors stay out.",
        verdict: "strong",
      },
      blocks: [
        {
          kind: "p",
          text: "The grid. One packet in, every city and state on a page, draft emails for whoever hasn't approved. Doctor recruiting stays out until they use this instead of the spreadsheet. That's the ask.",
        },
      ],
    },
    partner: [
      {
        kind: "p",
        text: "That holds as a greenlight demo, on the evidence we have. What changes my mind: the sponsor will not look at anything that leaves the doctors out. Then you still have three products.",
      },
      {
        kind: "p",
        text: "You have not watched the work. Have you sat with someone while they ran an approval, without helping them? What did they do that surprised you?",
      },
    ],
  },
  {
    id: "observation",
    phase: "Q6 · Survives a reorg?",
    customer: {
      example: true,
      note: {
        theme: "Observation",
        summary: "Example: no shadowing. Only the sponsor's description of the work.",
        verdict: "flag",
      },
      blocks: [
        {
          kind: "p",
          text: "We haven't. It was a conversation with the Chief Marketing MD. He described the process. We never saw the spreadsheet move.",
        },
      ],
    },
    partner: [
      {
        kind: "p",
        text: "Then we have the narration, not the work. People skip the tracker. They text the approver. They keep a private file because the shared one is wrong. A marketing meeting will not show you that. I will not invent a surprise you didn't see.",
      },
      {
        kind: "p",
        text: "Last question. Not a growth rate. Does this survive a reorg? If study-start is folded, outsourced, or moved under a different officer, does this get more essential, or does it strand on today's sponsor?",
      },
    ],
  },
  {
    id: "future",
    phase: "Phase 3 · Premises",
    customer: {
      example: true,
      note: {
        theme: "Future fit",
        summary: "Example: survives on the grid. Dies if a CRO takes the work.",
        verdict: "strong",
      },
      blocks: [
        {
          kind: "p",
          text: "More essential if the packet stays the source of truth and the work stays manual. It dies if they hand study-start to an outside CRO, or to an internal shared service that already has a system.",
        },
        {
          kind: "p",
          text: "It should not die just because the Chief Marketing MD moves. If the tool only works through his relationship, a reorg kills it. If it sits on the packet and the grid, it might survive him.",
        },
      ],
    },
    partner: [
      {
        kind: "p",
        text: "Position: the relationship version dies in a reorg. The grid version might not. Right now you are selling the relationship, because that is who is in the room.",
      },
      {
        kind: "p",
        ask: true,
        text: "Premises. Agree or disagree. If you disagree, we revise. We do not design.",
      },
      {
        kind: "p",
        lead: "1",
        text: "The problem worth a demo is the city-and-state check and the verification emails. Recruiting the doctors is a different project.",
      },
      {
        kind: "p",
        lead: "2",
        text: "Demand is not shown. A marketing sponsor and a promised person. No clinical owner, no watched session, nobody who would be upset tomorrow.",
      },
      {
        kind: "p",
        lead: "3",
        text: "The manual hours are real, and the sponsor says the delays are holding up funding. That justifies a one-study demo. It does not justify a platform.",
      },
    ],
  },
  {
    id: "premises",
    phase: "Phase 4 · Alternatives",
    customer: {
      example: true,
      note: {
        theme: "Premises",
        summary: "Example: all three premises agreed. A demo, not a platform.",
        verdict: "strong",
      },
      blocks: [
        {
          kind: "p",
          text: "Agree. All three. Doctors are out of the first demo. We don't have demand beyond the sponsor. The one-study grid is what we put in front of them.",
        },
      ],
    },
    partner: [
      {
        kind: "p",
        text: "Three approaches. You pick. I'll state which one the evidence supports.",
      },
      {
        kind: "p",
        lead: "A",
        text: "Approval grid. The minimal one. One packet, the city-and-state grid, draft emails. Effort S. Risk low. It fits a working session and it looks like their spreadsheet. It does not send the mail, and it needs them to share a packet.",
      },
      {
        kind: "p",
        lead: "B",
        text: "Tracker copilot. Spreadsheet plus mailbox, stale rows flagged, email only after a human confirms. Effort M. Risk medium. It needs a clinical owner and an IT yes. You have neither.",
      },
      {
        kind: "p",
        lead: "C",
        text: "Study-start system of record. The ideal architecture. Ingest the packet, a state per city, an approver directory, and only later the doctor network. Effort XL. Risk high. Right shape later. Wrong thing to build now.",
      },
      {
        kind: "p",
        text: "Recommendation: A. A greenlight is the decision in front of you. A system of record is not. Which one?",
      },
    ],
  },
  {
    id: "approach",
    phase: "Phase 5 · The assignment",
    customer: {
      example: true,
      note: {
        theme: "Approach",
        summary: "Example: chose A, the one-study grid, for the working session.",
        verdict: "strong",
      },
      blocks: [
        {
          kind: "p",
          text: "A. The one-study approval grid. We take it to the working session with the person they assign.",
        },
      ],
    },
    partner: [
      {
        kind: "p",
        text: "A. No code. The page is a draft design, and the decision on it is approve, revise, or start over.",
      },
      {
        kind: "p",
        text: "The assignment: book the session with the person Aetna names. They open one recent study. You leave the city-and-state grid and the draft emails for the gaps. You do not present a platform, and you do not show doctor recruiting.",
      },
      {
        kind: "p",
        text: "Assemble the notes. That page is the close of the hour.",
      },
    ],
  },
];

export const summary = {
  title: "Clinical study approval grid",
  meta: "Office hours · 9 Dec 2026 · Draft · Startup mode · Intrapreneurship",
  problem:
    "Confirming every city and state, then emailing those approvers, takes 2–5 hours a step at $500 an hour. Recruiting more than 100 doctors is a second product. The account is Aetna Health, New York. The sponsor is the Chief Marketing MD; clinical operations or medical affairs usually own this, and they are not in the room. They agreed to put a real person on their side. The urgency they named: study delays are holding up funding.",
  premises: [
    "Demo the city-and-state check and the verification emails. Leave doctor recruiting out.",
    "Demand is unproven: a marketing sponsor and a promised person. No clinical owner, no watched workflow.",
    "The hours, and delays the sponsor says are holding up funding, justify one study. They do not justify a platform.",
  ],
  premiseNote: "Agreed in the example continuation.",
  approachTitle: "A — Approval grid",
  approach:
    "One study packet. Every city and state marked approved, missing, or stale. Draft verification emails for the gaps. Effort S, risk low. Chosen because the evidence supports a greenlight and does not support a system of record.",
  considered:
    "Also considered: B, a mailbox copilot that needs IT and a clinical owner. C, a study-start system of record — the long-term shape, and the wrong first build.",
  assignment:
    "Book a working session with the person Aetna assigns. They open one recent study. Leave the city-and-state grid and the draft emails for the gaps. No platform. No recruiting demo.",
  success: "You can tell it worked if they edit or forward those drafts instead of going back to the spreadsheet.",
  open: "If they will not look unless the hundred doctors are in the demo, A is the wrong wedge and the premises reopen.",
  diagnostic: [
    {
      label: "Demand",
      text: "Warm intro. Chief Marketing MD, a person to be named, funding blocked by study delays. No payment, no behavior.",
      example: false,
    },
    {
      label: "Status quo",
      text: "Spreadsheet, Outlook, on the order of a dozen studies a year, about $1,000–$2,500 a pass.",
      example: true,
    },
    {
      label: "Who",
      text: "No named operator. The only named human is still the marketing MD.",
      example: true,
    },
  ],
  exampleFoot:
    "Example data, from the status-quo answer on: the workaround, the unnamed operator, the wedge, observation, the reorg, and the choice of A.",
};

export const answerTotal = beats.filter((beat) => beat.customer).length;

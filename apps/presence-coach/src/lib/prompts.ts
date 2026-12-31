export type PromptId = "miss" | "next" | "dread" | "custom";

export interface Sample {
  text: string;
  /** Made up along with the text, so pace and pauses have something to read. */
  durationSec: number;
  pauses: number[];
}

export interface Prompt {
  id: PromptId;
  title: string;
  hint: string;
  field?: { label: string; placeholder: string };
  ask: (detail: string) => string;
  samples: { rough: Sample; stronger: Sample };
}

const MISS: Prompt["samples"] = {
  rough: {
    text: "Um, so, great question. Basically it was, like, a tough quarter and, you know, there were a lot of moving parts. We came in at $4.2 million against a plan of $5 million, so... I think maybe the pipeline was sort of soft and some deals kind of slipped, right? I guess the point is we started two big renewals too late. Hopefully it gets better next quarter, so...",
    durationSec: 21,
    pauses: [],
  },
  stronger: {
    text: "We missed because we started two big renewals six weeks too late. We closed $4.2 million against a plan of $5 million. That's like one customer in six walking out before they pay. So we have to hold two new hires until May. I own the late start. I'll call both customers by Friday, and I'll bring a renewal calendar to our next meeting.",
    durationSec: 29,
    pauses: [1.7, 2.1],
  },
};

const PROMPTS_BY_ID: Record<PromptId, Prompt> = {
  miss: {
    id: "miss",
    title: "Why did you miss the number?",
    hint: "A board question",
    ask: () => "Why did you miss the number?",
    samples: MISS,
  },
  next: {
    id: "next",
    title: "What happens next on X?",
    hint: "An update or a pitch",
    field: { label: "What is X?", placeholder: "the launch" },
    ask: (detail) => `What happens next on ${detail || "X"}?`,
    samples: {
      rough: {
        text: "Well, let me give you some background first. We've been working on the launch for a while and, um, the team has done, you know, a ton of work, and there are 340 people on the waiting list, and we're basically waiting on the security review, which is kind of taking longer than we thought, and then there's the pricing, which might change, so... We'll see how it goes, right?",
        durationSec: 22,
        pauses: [],
      },
      stronger: {
        text: "The launch moves to March 9 because the security review needs two more weeks. There are 340 people on the waiting list. Picture a full train car of people who already said yes. That means every week we wait, some of them stop caring. I'll write to all of them by Friday with the new date. Our security lead signs off on March 2.",
        durationSec: 28,
        pauses: [1.6, 2.3],
      },
    },
  },
  dread: {
    id: "dread",
    title: "The question you hope nobody asks",
    hint: "Write it down, then answer it",
    field: { label: "Your question", placeholder: "Did you know about the outage before customers did?" },
    ask: (detail) => detail || "The question you hope nobody asks",
    samples: {
      rough: {
        text: "Thanks for asking. Um, no comment on the details of that. Mistakes were made, and, like, everyone was doing their best, you know. It probably affected 1,200 accounts, maybe more. I guess we might share more later, so...",
        durationSec: 12,
        pauses: [],
      },
      stronger: {
        text: "Yes, we knew about the outage 40 minutes before we told customers. 1,200 accounts could not log in. That's like locking the doors of a full concert hall and not saying why. That means people have a fair reason to doubt us. From now on, the on-call lead posts a notice within ten minutes. I'll send you the first monthly record by the end of January.",
        durationSec: 31,
        pauses: [2.0, 1.8, 1.6],
      },
    },
  },
  custom: {
    id: "custom",
    title: "Your own question",
    hint: "Anything you have to answer",
    field: { label: "Your question", placeholder: "Why should we fund this now?" },
    ask: (detail) => detail || "Your own question",
    samples: MISS,
  },
};

export const PROMPTS: Prompt[] = [PROMPTS_BY_ID.miss, PROMPTS_BY_ID.next, PROMPTS_BY_ID.dread, PROMPTS_BY_ID.custom];

export function promptById(id: PromptId): Prompt {
  return PROMPTS_BY_ID[id];
}

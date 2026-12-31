import { describe, expect, test } from "bun:test";
import {
  analyze,
  CHECKS,
  classifyEnding,
  detectStructure,
  findBigNumbers,
  findEvasions,
  findFillers,
  firstFix,
  wordsPerMinute,
  type CheckId,
} from "./analyze";
import { lessonByNumber } from "./lessons";
import { PROMPTS } from "./prompts";
import { countWords, splitSentences } from "./text";

const ARTICLE_EXAMPLE =
  "Sales are down 8 percent. So we can't hire in March. I'll call our ten biggest customers by Friday.";

const fillersIn = (text: string) => findFillers(text).map((s) => text.slice(s.start, s.end).toLowerCase());
const endingsOf = (text: string) => splitSentences(text).map(classifyEnding);
const statusOf = (text: string, id: CheckId, extra: { durationSec?: number; pauses?: number[] } = {}) =>
  analyze({ text, ...extra })?.checks.find((c) => c.id === id)?.status;

describe("text", () => {
  test("counts contractions, money and decimals as one word", () => {
    expect(countWords("We can't spend $4.2 million, not 8%.")).toBe(7);
    expect(countWords("  ")).toBe(0);
  });

  test("splits sentences without breaking decimals or abbreviations", () => {
    expect(splitSentences("We closed $4.2 million. Dr. Lee agreed. Done").map((s) => s.text)).toEqual([
      "We closed $4.2 million.",
      "Dr. Lee agreed.",
      "Done",
    ]);
  });

  test("keeps offsets into the original text", () => {
    const text = "  One thing.\nAnother “thing” here.";
    for (const s of splitSentences(text)) expect(countWords(text.slice(s.start, s.end))).toBe(countWords(s.text));
  });
});

describe("filler words", () => {
  test("counts every listed filler", () => {
    expect(fillersIn("Um, it was, uh, basically fine, you know, and sort of, like, done.")).toEqual([
      "um", "uh", "basically", "you know", "sort of", "like",
    ]);
  });

  test("leaves ordinary uses of like alone", () => {
    expect(fillersIn("I would like to help customers like yours. It looks like rain.")).toEqual([]);
    expect(fillersIn("That's like a full train. Like I said, we are ready.")).toEqual([]);
  });

  test("catches like as a verbal tic", () => {
    expect(fillersIn("It was like really hard and like nobody knew.")).toEqual(["like", "like"]);
  });

  test("leaves real uses of you know, sort of and kind of alone", () => {
    expect(fillersIn("Do you know the date? As you know, this kind of delay is new.")).toEqual([]);
    expect(fillersIn("You know what we decided.")).toEqual([]);
  });

  test("does not match inside other words", () => {
    expect(fillersIn("The summer album was unlikely to hum.")).toEqual([]);
  });
});

describe("words per minute", () => {
  test("divides words by minutes", () => {
    expect(wordsPerMinute(150, 60)).toBe(150);
    expect(wordsPerMinute(70, 30)).toBe(140);
  });

  test("is not scored without a usable time", () => {
    expect(wordsPerMinute(100, undefined)).toBeNull();
    expect(wordsPerMinute(100, 2)).toBeNull();
    expect(wordsPerMinute(100, Number.NaN)).toBeNull();
    expect(statusOf(ARTICLE_EXAMPLE, "pace")).toBe("skip");
  });

  test("passes inside the band and fails outside it", () => {
    expect(countWords(ARTICLE_EXAMPLE)).toBe(19);
    expect(statusOf(ARTICLE_EXAMPLE, "pace", { durationSec: 8 })).toBe("pass");
    expect(statusOf(ARTICLE_EXAMPLE, "pace", { durationSec: 5 })).toBe("fix");
    expect(statusOf(ARTICLE_EXAMPLE, "pace", { durationSec: 20 })).toBe("fix");
  });
});

describe("What? So What? Now What?", () => {
  test("finds the article's own example in order", () => {
    const s = detectStructure(ARTICLE_EXAMPLE);
    expect(s.inOrder).toBe(true);
    expect(ARTICLE_EXAMPLE.slice(s.soWhat ?? 0)).toStartWith("So we can't");
    expect(ARTICLE_EXAMPLE.slice(s.nowWhat ?? 0)).toStartWith("I'll call");
  });

  test("reports what is missing", () => {
    expect(detectStructure("Sales are down 8 percent. It was a slow month.")).toMatchObject({
      soWhat: null, nowWhat: null, inOrder: false,
    });
    expect(detectStructure("Sales are down 8 percent. That means we can't hire.").nowWhat).toBeNull();
  });

  test("notices the wrong order", () => {
    const text = "Sales are down 8 percent. I'll call our customers by Friday. That means we can't hire.";
    const s = detectStructure(text);
    expect([s.what, s.soWhat, s.nowWhat]).not.toContain(null);
    expect(s.inOrder).toBe(false);
  });

  test("does not read 'well', 'ill' or 'so I'll' as the wrong part", () => {
    expect(detectStructure("The team was ill and the plan went well enough.").nowWhat).toBeNull();
    expect(detectStructure("Sales are down this month, so I'll call customers.").soWhat).toBeNull();
  });

  test("handles curly apostrophes", () => {
    expect(detectStructure(ARTICLE_EXAMPLE.replaceAll("'", "’")).inOrder).toBe(true);
  });
});

describe("sentence endings", () => {
  test("tells clear, trailing and approval-seeking endings apart", () => {
    expect(endingsOf("We missed it. It was hard, so... We fixed it, right? That is right.")).toEqual([
      "clear", "trailing", "tag", "clear",
    ]);
  });

  test("accepts sentences that properly end in so", () => {
    expect(endingsOf("I think so. We did so.")).toEqual(["clear", "clear"]);
    expect(endingsOf("We were late so.")).toEqual(["trailing"]);
  });

  test("flags a run-on", () => {
    expect(endingsOf(`${"we kept going ".repeat(12)}today.`)).toEqual(["run-on"]);
  });

  test("a weak last sentence fails the check on its own", () => {
    const solid = "We hit the plan. ".repeat(9);
    expect(statusOf(`${solid}We are ready.`, "endings")).toBe("pass");
    expect(statusOf(`${solid}We are ready, right?`, "endings")).toBe("fix");
  });
});

describe("straight answer", () => {
  test("flags a dodge", () => {
    expect(findEvasions("No comment. We will talk later.")).toHaveLength(1);
    expect(findEvasions("I can't discuss that today.")).toHaveLength(1);
  });

  test("allows saying you can't share something and why", () => {
    expect(findEvasions("I can't share that yet because the contract is not signed.")).toHaveLength(0);
  });

  test("allows a couple of hedges but not a pile", () => {
    expect(statusOf("We will probably ship in March and I think the team is ready.", "straight")).toBe("pass");
    expect(statusOf("Maybe we ship in March, perhaps April, and I guess it might slip.", "straight")).toBe("fix");
  });
});

describe("point first", () => {
  test("passes a direct first sentence", () => {
    expect(statusOf(ARTICLE_EXAMPLE, "point")).toBe("pass");
  });

  test("flags wind-ups, even behind fillers", () => {
    expect(statusOf("Um, so, that's a great question. We missed the plan by a lot.", "point")).toBe("fix");
    expect(statusOf("Let me give you some background. We missed the plan.", "point")).toBe("fix");
  });

  test("flags a buried point", () => {
    expect(statusOf("The market moved in June. Our team changed. The point is we were late.", "point")).toBe("fix");
  });
});

describe("numbers", () => {
  test("finds money, percentages, large counts and long spans of years", () => {
    expect(findBigNumbers("$4.2 million, 8 percent, 1,200 accounts, forty-five stores, seven years").map((n) => n.value)).toEqual([
      4_200_000, 8, 1200, 45, 7,
    ]);
  });

  test("skips calendar years, small counts, quarters and durations", () => {
    expect(findBigNumbers("In 2026 our two teams met 3 times in Q3 for 40 minutes.")).toEqual([]);
  });

  test("passes the article's light bulb and fails a bare number", () => {
    const bulb =
      "The bulb lasts seven years. Put it in when your child is learning to walk, and change it when that child is in second grade.";
    expect(statusOf(bulb, "number")).toBe("pass");
    expect(statusOf(ARTICLE_EXAMPLE, "number")).toBe("fix");
  });

  test("is not scored without a big number", () => {
    expect(statusOf("We were late because we started late and nobody checked.", "number")).toBe("skip");
  });
});

describe("quiet seconds", () => {
  test("needs speech timing", () => {
    expect(statusOf(ARTICLE_EXAMPLE, "quiet")).toBe("skip");
    expect(statusOf(ARTICLE_EXAMPLE, "quiet", { pauses: [] })).toBe("fix");
    expect(statusOf(ARTICLE_EXAMPLE, "quiet", { pauses: [0.4] })).toBe("fix");
    expect(statusOf(ARTICLE_EXAMPLE, "quiet", { pauses: [2] })).toBe("pass");
  });
});

describe("scoring", () => {
  test("is deterministic", () => {
    for (const prompt of PROMPTS) {
      for (const sample of Object.values(prompt.samples)) {
        const first = JSON.stringify(analyze(sample));
        for (let i = 0; i < 25; i++) expect(JSON.stringify(analyze({ ...sample }))).toBe(first);
      }
    }
  });

  test("needs a minimum number of words", () => {
    expect(analyze({ text: "" })).toBeNull();
    expect(analyze({ text: "We were late to it." })).toBeNull();
  });

  test("leaves unscored checks out of the total", () => {
    const result = analyze({ text: ARTICLE_EXAMPLE });
    expect(result?.checks).toHaveLength(8);
    expect(result?.scored).toBe(6);
    expect(result?.passed).toBe(5);
    expect(result && firstFix(result)?.id).toBe("number");
  });

  test("every check cites a real lesson, in the same order as the results", () => {
    for (const check of CHECKS) expect(lessonByNumber(check.lesson).n).toBe(check.lesson);
    expect(analyze({ text: ARTICLE_EXAMPLE })?.checks.map((c) => c.id)).toEqual(CHECKS.map((c) => c.id));
  });

  test("rough samples have plenty to fix and stronger samples pass", () => {
    for (const prompt of PROMPTS) {
      const rough = analyze(prompt.samples.rough);
      const stronger = analyze(prompt.samples.stronger);
      expect(rough?.checks.filter((c) => c.status === "fix").length).toBeGreaterThanOrEqual(5);
      expect(stronger?.checks.filter((c) => c.status !== "pass")).toEqual([]);
    }
  });

  test("marks stay inside the text", () => {
    const { text } = PROMPTS[0].samples.rough;
    for (const m of analyze({ text })?.marks ?? []) {
      expect(m.start).toBeGreaterThanOrEqual(0);
      expect(m.end).toBeLessThanOrEqual(text.length);
      expect(m.end).toBeGreaterThan(m.start);
    }
  });
});

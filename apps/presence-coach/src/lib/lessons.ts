export interface Lesson {
  n: number;
  title: string;
  credit: string;
  /** Study: the article cites an experiment. Taught: it is what the person teaches. */
  kind: "Study" | "Taught" | "Did not replicate";
  summary: string;
}

export const SOURCE = {
  title: "10 Harvard and Stanford Lessons on Executive Presence, And How to Use Each One",
  author: "Michael Barrick",
  url: "https://x.com/RealMikeBarrick/status/2138349420202918205",
};

export const LESSONS: Lesson[] = [
  {
    n: 1,
    title: "Harvard's Three Words",
    credit: "Alison Wood Brooks, Harvard Business School",
    kind: "Study",
    summary:
      "Of 140 students who gave a speech on camera, those who first said \"I am excited\" were rated more persuasive, confident and competent than those who said \"I am calm.\" The nerves stayed; they just got a better name.",
  },
  {
    n: 2,
    title: "Skip the Power Pose",
    credit: "Amy Cuddy, then at Harvard Business School; Dana Carney, co-author",
    kind: "Did not replicate",
    summary:
      "Five later studies looked for the hormone change from the first 42-person study and none found it, and Carney has written that she no longer believes the effect is real. Do the pose if you like it, but check the three facts your point rests on instead.",
  },
  {
    n: 3,
    title: "Harvard's Silent Half Minute",
    credit: "Nalini Ambady and Robert Rosenthal, Harvard",
    kind: "Study",
    summary:
      "Strangers rated half-minute silent clips of 13 teachers, and the ratings came close to what students said after a whole semester. Watch your own opening with the sound off, but don't size up others this fast: Ambady warned that stereotypes creep in.",
  },
  {
    n: 4,
    title: "Frei's Trust Triangle",
    credit: "Frances Frei, Harvard Business School",
    kind: "Taught",
    summary:
      "Trust stands on three things: you're being yourself, your thinking holds up, and you care about the person in front of you. If people doubt your thinking, say your point first and then give the reasons.",
  },
  {
    n: 5,
    title: "Stanford's Seven-Year Bulb",
    credit: "Chip Heath, Stanford",
    kind: "Taught",
    summary:
      "Students sold a seven-year light bulb by saying: put it in when your child is learning to walk, and change it when that child is in second grade. Turn your biggest number into a day, a trip or a person.",
  },
  {
    n: 6,
    title: "Stanford's Quiet Second",
    credit: "Deborah Gruenfeld, Stanford",
    kind: "Taught",
    summary:
      "Talking to fill a silence gives your power away, and people sound sure when their sentences have a clear end. Say the sentence right to the period, then count to two.",
  },
  {
    n: 7,
    title: "Stanford's Mirror Problem",
    credit: "Jeremy Bailenson, Stanford",
    kind: "Taught",
    summary:
      "Seeing yourself on a video call is like being followed around all day with a mirror, and people are harder on themselves when they can see themselves. Check your frame once, then hide the picture of yourself.",
  },
  {
    n: 8,
    title: "What? So What? Now What?",
    credit: "Matt Abrahams, Stanford",
    kind: "Taught",
    summary:
      "Answer in this order: what it is, why it matters to the people listening, and what happens next. Stopping after the first part leaves them to guess the rest.",
  },
  {
    n: 9,
    title: "Harvard's Honest F",
    credit: "Leslie John, Kate Barasz and Michael Norton, Harvard",
    kind: "Study",
    summary:
      "Of 178 people choosing between two candidates, 89 percent hired the one who admitted to an F over the one who chose not to answer. If you can't share something, say so and say why.",
  },
  {
    n: 10,
    title: "Harvard's Nodding Problem",
    credit: "A Harvard team (not named in the article)",
    kind: "Study",
    summary:
      "In 25-minute video chats between 200 strangers, minds had wandered about a quarter of the time, and the speaker usually missed it. A nod tells you little, so ask about the last thing they said and say it back in your own words.",
  },
];

export function lessonByNumber(n: number): Lesson {
  const lesson = LESSONS.find((item) => item.n === n);
  if (!lesson) throw new Error(`Unknown lesson ${n}`);
  return lesson;
}

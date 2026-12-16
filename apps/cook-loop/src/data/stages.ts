export type Stage = {
  id: string;
  title: string;
  summary: string;
  points: string[];
  inThisRun: string;
};

export const stages: Stage[] = [
  {
    id: "intake",
    title: "Intake",
    summary:
      "One message, every open question, a default on each. After that the run does not ask again.",
    points: [
      "Skip what the prompt, the attachments, or a filled brief already answered.",
      "Write cook/BRIEF.md and start cook/ROUNDS.md.",
      "Decide and log it under Decisions. The person may be away.",
    ],
    inThisRun:
      "The task already said what to build: one original still, a small web component, and three or four iterations. Those lines are the brief.",
  },
  {
    id: "target",
    title: "Target",
    summary:
      "References are the minimum bar, not a mood board. Each image becomes a shot with a fixed camera.",
    points: [
      "Study every reference at full size before building.",
      "cook/SHOTS.md records camera, framing, and what to take from each image.",
      "Motion references are read frame by frame. Take from many. Never copy one element 1:1.",
    ],
    inThisRun:
      "One shot, S01, at a fixed 360 by 480 viewport. The reference is an original drawing made for this run and frozen as cook/refs/R01.png.",
  },
  {
    id: "bar",
    title: "Bar",
    summary:
      "A number per dimension, so a strong average cannot hide the weakest one.",
    points: [
      "Stills are 0 to 100. A stretch such as 99.9 is meant to stay out of reach when the work first runs.",
      "Video is out of 10. References around 8.5 mean a target of 9 or more.",
      "Models rate themselves high. A person's estimate becomes a calibration offset and is subtracted from later medians.",
      "Measured numbers come from a command. Critic scores are eyeballed. Keep them apart.",
    ],
    inThisRun:
      "Composition, light, color, materials, and detail are each 99.9. Motion is not on the stills rubric, so it is not scored. Calibration offset: none yet.",
  },
  {
    id: "rules",
    title: "Rules",
    summary:
      "Defaults unless the brief changes them. The person's own bans add to the list.",
    points: [
      "Zero external assets when the point is the work itself: meshes, textures, shaders, and effects in code.",
      "Sound is code-made only if it holds up. Otherwise use licensed free audio and credit it.",
      "Slop ban: eyebrow labels, monospace uppercase, random serif fonts, purple gradients, beige, 01/02/03 counters, glowing orbs, shockwave rings, decorative particles, long thin decorative lines, em dashes.",
      "Color matches the reference: not grey, not washed out, not oversaturated.",
      "A weak GPU keeps realtime cheap and takes quality from offline rendering.",
    ],
    inThisRun:
      "The component is CSS and inline SVG only. It does not sample the reference as a texture. There is no sound. Round 1 breaks the ban with a glowing circle, and later rounds have to paint a lantern instead.",
  },
  {
    id: "time",
    title: "Time",
    summary:
      "Demos get a floor. Small jobs get a hard cap. Usage stays under the window.",
    points: [
      "A demo floor is at least 8 hours. Done after 2 hours means the bar was read too low.",
      "Small jobs get a hard cap. Capped jobs have no floor.",
      "Pace a 5 hour window at about 20% per hour and about 99% in total, never 100%.",
      "Depth over breadth: make one shot exceptional before expanding.",
    ],
    inThisRun:
      "Hard cap of 4 rounds, because the task asked for a short loop. There is no 8 hour floor. The clock is read at each round boundary and written in the ledger.",
  },
  {
    id: "loop",
    title: "Loop",
    summary:
      "Build, capture the same framing, compare, measure, ask fresh critics, log, and continue.",
    points: [
      "Focus order: open feedback, then a dimension far below the bar, then the largest gap, then far detail.",
      "Side by side is reference on the left and the render on the right.",
      "At least two critics with no history, no code, and no brief. They see the image and the rubric. Take the median. If they differ by more than 10 on a dimension, add another critic.",
      "The builder's own score is logged and never decides a stop.",
      "Send the stills and keep going. Run the stop check.",
    ],
    inThisRun:
      "Each round on this page was captured, compared with the skill's side-by-side script, measured with the color check, and scored by fresh reviewers. Scrub the rounds to read what they wrote.",
  },
  {
    id: "gate",
    title: "Gate",
    summary:
      "Stills go out after every round. The final export waits for a yes.",
    points: [
      "The note says what changed, the scores, and the next focus. Do not pause for a reply.",
      "A person's words beat the critic order. Log them exactly.",
      "Do not start the final render, or any other long export, before the stills are approved.",
    ],
    inThisRun:
      "No one approved these stills. The final export was not started. The notes on this page are the progress notes.",
  },
  {
    id: "ship",
    title: "Ship",
    summary:
      "After approval, render the deliverable and check the file. Publish only if the brief allows it.",
    points: [
      "A video for X: the first frame is the thumbnail, best scene first, a new scene every 6 to 7 seconds, no text on screen, licensed music credited, 1080p at 30fps is enough.",
      "A public repo: README, credits, the real prompt, and honest numbers.",
      "Push or publish only when BRIEF.md allows it.",
    ],
    inThisRun:
      "This teaching run does not ship a harbor film. Athenaion, the published Cook example, reports about 45 hours, 55 subagents, about 45k lines, about 11M output tokens, and a 4K render. Those figures are from that repo, not from this cap of four rounds.",
  },
];

export const criticPrompt = `You are a strict art director seeing this work for the first time.
Each image shows a reference on the left and a render on the right.
For each image, score how close the right side is to the left side, 0 to 100, on:
composition, light, color, materials, detail density (near and far).
100 means a viewer could not tell which one is the reference. The bar is 99.9.
Then list the 3 biggest gaps per image: where (region), what is wrong, what to change.
End with the single weakest area across all images.
Format:
S01: composition NN, light NN, color NN, materials NN, detail NN
S01 gaps: 1) ... 2) ... 3) ...
Weakest: ...`;

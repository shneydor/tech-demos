import type { Dimension } from "../lib/score.ts";

export const referenceStill = "stills/R01.png";

export const runMeta = {
  title: "Harbor lantern",
  shot: "S01",
  started: "2026-12-16 22:34 UTC",
  capLabel: "4 rounds",
  calibrationOffset: 0,
  calibrationNote: "none yet. No estimate was given during this run.",
  cappedJob: true,
  stillsApproved: false,
  finalChecked: false,
  scoreKind: "fresh-critics" as const,
};

export type CriticNote = {
  name: string;
  model: string;
  scores: Record<Dimension, number>;
  gaps: [string, string, string];
  weakest: string;
};

export type RoundLog = {
  n: number;
  focus: string;
  changes: string[];
  critics: CriticNote[];
  own: Record<Dimension, number>;
  measured: {
    saturationMean: number;
    saturationWorst: number;
    brightnessMean: number;
    brightnessWorst: number;
    pixelMae: number;
    changedPixels: number;
  };
  reviewNote: string;
  notChecked: string[];
  nextFocus: string;
  still: string;
  compare: string;
  capturedAt: string;
};

const notChecked = [
  "Sound was not reviewed. This still has no audio.",
  "Seconds per offline frame: not measured. The still is a CSS screenshot, not a path-traced frame.",
  "Sub-frame accumulation: not checked, for the same reason.",
  "Usage window: not readable. This run has no 5 hour window.",
];

const score = (composition: number, light: number, color: number, materials: number, detail: number) => ({
  composition,
  light,
  color,
  materials,
  detail,
});

export const rounds: RoundLog[] = [
  {
    n: 1,
    capturedAt: "2026-12-16 22:34 to 22:51 UTC",
    still: "stills/r01.png",
    compare: "stills/compare-r01.png",
    focus: "First build of S01, before any score existed.",
    changes: [
      "Flat grey-blue sky with the horizon too high.",
      "A full white disk in the upper right.",
      "A yellow circle on a grey stick, with a glow around it.",
      "Flat water and one plain quay rectangle. No boat, rope, stones, or headland.",
    ],
    critics: [
      {
        name: "Critic A",
        model: "composer-2.5",
        scores: score(42, 17, 24, 11, 14),
        gaps: [
          "Sky and distant right: flat gray slab, no navy-to-orange horizon, no stars, no mountain silhouette or hillside window. Restore the dusk gradient, the stars, and the landmass with its small warm window.",
          "Foreground pier and lamp: beige strip with a stick and a yellow blob, no coursed stone, cleat, barred lantern, or warm spill. Rebuild the masonry, the lantern housing, and the light on the blocks.",
          "Water and midground: a single teal band, no boat, rope, or mooring. Add the dark hull, the rope to the cleat, and water tone tied to the sky.",
        ],
        weakest: "detail density",
      },
      {
        name: "Critic B",
        model: "gemini-4-neon-medium",
        scores: score(18, 12, 15, 8, 5),
        gaps: [
          "Sky and horizon: flat gray, horizon too high, full white moon on the upper right, no stars and no headland. Use a dusk gradient, drop the horizon, put a crescent at upper left, and add the ridge with its small light.",
          "Water: flat teal, no depth, no reflection, no boat. Add a gradient, a warm reflection, and the rowboat with its oar and rope.",
          "Quay and lamp: flat ground and a centered grey stick with a yellow circle. Build stone courses, a cleat, a coil, and a housed lantern on a wood post.",
        ],
        weakest: "detail density, near and far",
      },
      {
        name: "Critic C",
        model: "grok-4.7-medium",
        scores: score(34, 20, 31, 12, 9),
        gaps: [
          "Sky: flat gray-blue with a full disk at upper right. Paint a navy-to-orange horizon, move a crescent to upper left, and add the stars.",
          "Lantern and post: a yellow circle on a gray stick with no water reflection. Build a housed amber lantern on a wooden post, add the rope, and cast a warm streak on the water.",
          "Foreground and horizon: blank ground and empty water. Add the stone quay, the coil, the moored boat, and the dark ridge with its distant light.",
        ],
        weakest: "detail density",
      },
    ],
    own: score(28, 18, 22, 12, 8),
    measured: {
      saturationMean: -0.33,
      saturationWorst: -0.575,
      brightnessMean: 0.2,
      brightnessWorst: 0.382,
      pixelMae: 72.308,
      changedPixels: 172800,
    },
    reviewNote:
      "A third reviewer was added because composition differed by 24 between the first two (42 and 18).",
    notChecked,
    nextFocus: "Detail density. Median 9, the largest gap, and every reviewer named it weakest.",
  },
  {
    n: 2,
    capturedAt: "2026-12-16 22:51 to 22:53 UTC",
    still: "stills/r02.png",
    compare: "stills/compare-r02.png",
    focus: "Detail density. It had the largest gap, and every reviewer named it weakest.",
    changes: [
      "Added the boat, oar, rope, cleat, coil, stone courses, headland, far window, stars, and crescent.",
      "Replaced the glowing circle with a lantern housing on a wood post.",
      "Moved the horizon to the reference line so those forms could sit in the frame.",
      "Left the sky a flat blue-grey, with no water reflection and no dusk band.",
    ],
    critics: [
      {
        name: "Critic A",
        model: "composer-2.5",
        scores: score(98, 17, 36, 40, 51),
        gaps: [
          "Sky and horizon: flat desaturated blue-gray. Add a gradient from deep blue into orange-red twilight.",
          "Lamppost and pier: the lantern reads as flat yellow with no spill on the post, stones, or rope. Add warm light on the wood and the masonry.",
          "Water: missing the vertical lamp reflection and the soft boat shadow.",
        ],
        weakest: "light",
      },
      {
        name: "Critic B",
        model: "gemini-4-neon-medium",
        scores: score(94, 15, 28, 30, 62),
        gaps: [
          "Sky: flat slate-blue with no twilight gradient. Rebuild the ramp from midnight navy to amber at the horizon.",
          "Lantern, post, and quay: flat panes, an unshaded post, and no light on the stones. Add glow, a highlight on the post, and a warm pool on the quay.",
          "Water and boat: flat teal, no reflection, no ripples, and no hull shadow.",
        ],
        weakest: "light",
      },
      {
        name: "Critic C",
        model: "grok-4.7-medium",
        scores: score(88, 57, 49, 73, 66),
        gaps: [
          "Sky: the dusk bands are gone. The gradient is a flat slate blue. Rebuild it, darker at the top and warm at the horizon.",
          "Water under the lantern: the bright vertical reflection and the ripple strokes are missing.",
          "Quay at the post: lantern bounce is missing, so the stones stay cool gray.",
        ],
        weakest: "sky color, the dusk gradient",
      },
    ],
    own: score(84, 40, 46, 52, 64),
    measured: {
      saturationMean: -0.182,
      saturationWorst: -0.368,
      brightnessMean: 0.024,
      brightnessWorst: 0.195,
      pixelMae: 29.793,
      changedPixels: 171154,
    },
    reviewNote:
      "A third reviewer was added because detail differed by 11 between the first two (51 and 62). After three, light still spanned 15 to 57. The median is 17.",
    notChecked,
    nextFocus: "Light. Median 17, the largest remaining gap.",
  },
  {
    n: 3,
    capturedAt: "2026-12-16 22:53 to 22:56 UTC",
    still: "stills/r03.png",
    compare: "stills/compare-r03.png",
    focus: "Light. It was the largest gap, median 17.",
    changes: [
      "Painted the dusk gradient, the horizon sheen, and the lantern glass with a practical glow.",
      "Added the water reflection, the boat shadow, and a warm lip and pool on the quay.",
      "Left the stone courses and the post simpler than the reference.",
    ],
    critics: [
      {
        name: "Critic A",
        model: "composer-2.5",
        scores: score(99, 99, 99, 99, 99),
        gaps: [
          "Full frame: no offset, crop, or scale difference. No change.",
          "Lantern, dock, and water: glow, reflection, and falloff read the same. No change.",
          "Boat, headland, moon, and stars: near and far detail match. No change.",
        ],
        weakest: "materials",
      },
      {
        name: "Critic B",
        model: "gemini-4-neon-medium",
        scores: score(100, 100, 100, 100, 100),
        gaps: [
          "Entire frame: no composition or placement difference. No change.",
          "Sky, lantern, and water: no lighting or color difference. No change.",
          "Quay, boat, and ropes: no material or detail difference. No change.",
        ],
        weakest: "None. The two sides were called indistinguishable.",
      },
    ],
    own: score(92, 86, 88, 70, 78),
    measured: {
      saturationMean: -0.005,
      saturationWorst: -0.026,
      brightnessMean: 0,
      brightnessWorst: 0.006,
      pixelMae: 0.942,
      changedPixels: 25803,
    },
    reviewNote:
      "The first two reviewers differed by 1 point, so no third reviewer was added. The median is 99.5. A separate pixel count still found 25,803 pixels that differ.",
    notChecked,
    nextFocus: "Materials. Every median was tied at 99.5, and one reviewer named materials as weakest.",
  },
  {
    n: 4,
    capturedAt: "2026-12-16 22:56 to 22:58 UTC",
    still: "stills/r04.png",
    compare: "stills/compare-r04.png",
    focus: "Materials. The medians were tied, and one reviewer named materials as weakest.",
    changes: [
      "Recolored the stone courses to the reference's varied blocks.",
      "Gave the post the reference wood highlight.",
    ],
    critics: [
      {
        name: "Critic A",
        model: "composer-2.5",
        scores: score(100, 99, 100, 100, 100),
        gaps: [
          "Lamp halo: the falloff may read a hair softer on the right. Tighten the glow to the reference.",
          "Water reflection: the column's edge or height may differ slightly. Match width and opacity.",
          "Boat shadow: the oval may differ by a step. Align size and edge softness.",
        ],
        weakest: "light",
      },
      {
        name: "Critic B",
        model: "gemini-4-neon-medium",
        scores: score(100, 100, 100, 100, 100),
        gaps: [
          "Full frame: no composition or placement difference. No change.",
          "Lantern, sky, and water: no lighting or color difference. No change.",
          "Stone quay, boat, and headland: no material or detail difference. No change.",
        ],
        weakest: "None. The two sides were called indistinguishable.",
      },
    ],
    own: score(97, 97, 97, 96, 97),
    measured: {
      saturationMean: 0,
      saturationWorst: 0,
      brightnessMean: 0,
      brightnessWorst: 0,
      pixelMae: 0.001,
      changedPixels: 4,
    },
    reviewNote:
      "The reviewers differed by 1 on light, so no third reviewer was added. The light median is 99.5. A pixel count found 4 pixels that still differ, on the metal band of the post.",
    notChecked,
    nextFocus: "The cap is reached. Light is still under 99.9. The stills are not approved, so the final export stays unstarted.",
  },
];

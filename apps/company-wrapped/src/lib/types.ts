export type Locale = "en" | "he";
export type Look = "soft" | "pop" | "mono";
export type GroundName = "dark" | "light" | "signature" | "second" | "soft" | "loud";

export type Launch = { en: string; he: string };
export type Surprise = { leadEn: string; leadHe: string; lineEn: string; lineHe: string };
export type Milestone = { monthEn: string; monthHe: string; textEn: string; textHe: string };
export type StartedRow = {
  labelEn: string;
  labelHe: string;
  fromEn: string;
  fromHe: string;
  toEn: string;
  toHe: string;
};
export type Snippet = { name: string; time: string; textEn: string; textHe: string; channel: string };
export type Award = { titleEn: string; titleHe: string; name: string; lineEn: string; lineHe: string };
export type AiModel = { name: string; commits: number };
export type EmojiStat = { char: string; count: number };

export type CompanyLedger = {
  id: string;
  name: string;
  nameHe: string;
  year: number;
  brandColor: string;
  look: Look;
  timezone: string;
  productUpdates: number;
  monthlyShape: number[];
  monthlyUpdates: number[];
  featureCount: number;
  launches: Launch[];
  aiShare: number;
  aiModels: AiModel[];
  busiestDay: {
    iso: string;
    whyEn: string;
    whyHe: string;
    builds: number;
    commits: number;
  };
  surprises: Surprise[];
  coffeesPerDay: number;
  headcountStart: number;
  headcountEnd: number;
  milestones: Milestone[];
  started: StartedRow[];
  lateMessages: number;
  latestTime: string;
  snippets: Snippet[];
  emoji: EmojiStat[];
  loved: {
    name: string;
    channel: string;
    aboutEn: string;
    aboutHe: string;
    quoteEn: string;
    quoteHe: string;
  };
  awards: Award[];
};

export type Ground = {
  name: GroundName;
  background: string;
  text: string;
  label: string;
  secondary: string;
};

export type Theme = {
  look: Look;
  displayFont: string;
  textFont: string;
  grounds: Ground[];
  contrastNote: string | null;
};

export type CardKind =
  | "opener"
  | "bars"
  | "launches"
  | "ring"
  | "calendar"
  | "surprises"
  | "coffees"
  | "year"
  | "started"
  | "clock"
  | "chat"
  | "award"
  | "wrap";

export type StoryCard = {
  id: string;
  kind: CardKind;
  ground: GroundName;
  label: string;
  title: string;
  number?: number;
  suffix?: string;
  line: string;
  snippets: string[];
};

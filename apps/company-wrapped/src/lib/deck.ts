import { formatDay, formatNumber, t } from "./i18n";
import type { CompanyLedger, GroundName, Locale, StoryCard } from "./types";

const GROUNDS: GroundName[] = [
  "signature",
  "dark",
  "light",
  "second",
  "soft",
  "loud",
  "dark",
  "light",
  "signature",
  "second",
  "soft",
  "loud",
  "dark",
  "signature",
];

export function displayName(ledger: CompanyLedger, locale: Locale): string {
  const fallback = locale === "he" ? ledger.nameHe : ledger.name;
  return fallback.trim() || (locale === "he" ? "חברה בדיונית" : "Fictional company");
}

export function buildDeck(ledger: CompanyLedger, locale: Locale): StoryCard[] {
  const copy = t(locale);
  const name = displayName(ledger, locale);
  const year = ledger.year;
  const peakMonth = ledger.monthlyUpdates.indexOf(Math.max(...ledger.monthlyUpdates));
  const monthName = new Intl.DateTimeFormat(locale === "he" ? "he-IL" : "en-US", {
    month: "long",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, peakMonth, 1)));

  const cards: StoryCard[] = [
    {
      id: "opener",
      kind: "opener",
      ground: GROUNDS[0]!,
      label: copy.yearInReview,
      title: `${copy.ourYear} ${copy.wrapped}`,
      line: locale === "he" ? `${name} — סיכום ${year}` : `${name} — ${year} Wrapped`,
      snippets: [copy.tapStart, copy.fictional],
    },
    {
      id: "big-one",
      kind: "bars",
      ground: GROUNDS[1]!,
      label: copy.theBigOne,
      title: formatNumber(ledger.productUpdates, locale),
      number: ledger.productUpdates,
      line: copy.productUpdatesShipped,
      snippets: [
        locale === "he"
          ? `החודש שלקח תאוצה: ${monthName}.`
          : `The month it took off: ${monthName}.`,
      ],
    },
    {
      id: "customers",
      kind: "launches",
      ground: GROUNDS[2]!,
      label: copy.customersGot,
      title: formatNumber(ledger.featureCount, locale),
      number: ledger.featureCount,
      line: copy.newFeatures,
      snippets: ledger.launches.slice(0, 3).map((launch) => (locale === "he" ? launch.he : launch.en)),
    },
    {
      id: "ai",
      kind: "ring",
      ground: GROUNDS[3]!,
      label: copy.aiTeammate,
      title: `${ledger.aiShare}%`,
      number: ledger.aiShare,
      suffix: "%",
      line: copy.aiShareLine,
      snippets: ledger.aiModels.slice(0, 3).map((model) => `${model.name} · ${formatNumber(model.commits, locale)}`),
    },
    {
      id: "busiest",
      kind: "calendar",
      ground: GROUNDS[4]!,
      label: copy.busiestDay,
      title: formatDay(ledger.busiestDay.iso, locale),
      line: locale === "he" ? ledger.busiestDay.whyHe : ledger.busiestDay.whyEn,
      snippets: [
        `${formatNumber(ledger.busiestDay.builds, locale)} ${locale === "he" ? "בילדים" : "builds"}`,
        `${formatNumber(ledger.busiestDay.commits, locale)} ${locale === "he" ? "קומיטים" : "commits"}`,
      ],
    },
    {
      id: "did-you-know",
      kind: "surprises",
      ground: GROUNDS[5]!,
      label: copy.didYouKnow,
      title: locale === "he" ? ledger.surprises[0]?.leadHe ?? copy.didYouKnow : ledger.surprises[0]?.leadEn ?? copy.didYouKnow,
      line: locale === "he" ? ledger.surprises[0]?.lineHe ?? "" : ledger.surprises[0]?.lineEn ?? "",
      snippets: ledger.surprises.slice(1, 3).map((surprise) =>
        locale === "he" ? `${surprise.leadHe}: ${surprise.lineHe}` : `${surprise.leadEn}: ${surprise.lineEn}`,
      ),
    },
    {
      id: "tokens",
      kind: "coffees",
      ground: GROUNDS[6]!,
      label: copy.tokens,
      title: formatNumber(ledger.coffeesPerDay, locale),
      number: ledger.coffeesPerDay,
      line: copy.coffeesLine,
      snippets: [
        locale === "he"
          ? "בלי סכום כסף על הכרטיס, כמו שהסקיל מבקש."
          : "No dollar amount on the card, as the skill asks.",
      ],
    },
    {
      id: "year",
      kind: "year",
      ground: GROUNDS[7]!,
      label: copy.yearCard,
      title: formatNumber(ledger.headcountEnd, locale),
      number: ledger.headcountEnd,
      line: copy.peopleNow,
      snippets: ledger.milestones.slice(0, 3).map((milestone) =>
        locale === "he" ? `${milestone.monthHe} · ${milestone.textHe}` : `${milestone.monthEn} · ${milestone.textEn}`,
      ),
    },
    {
      id: "started",
      kind: "started",
      ground: GROUNDS[8]!,
      label: copy.whereStarted,
      title: locale === "he" ? "מאיפה ולאן" : "From and to",
      line:
        locale === "he"
          ? `${formatNumber(ledger.headcountStart, locale)} אנשים בהתחלה, ${formatNumber(ledger.headcountEnd, locale)} בסוף.`
          : `${formatNumber(ledger.headcountStart, locale)} people at the start, ${formatNumber(ledger.headcountEnd, locale)} at the end.`,
      snippets: ledger.started.slice(0, 3).map((row) =>
        locale === "he" ? `${row.fromHe} → ${row.toHe}` : `${row.fromEn} → ${row.toEn}`,
      ),
    },
    {
      id: "anytime",
      kind: "clock",
      ground: GROUNDS[9]!,
      label: copy.workingAnytime,
      title: formatNumber(ledger.lateMessages, locale),
      number: ledger.lateMessages,
      line: copy.afterMidnight,
      snippets: [
        `${copy.latestNight} ${ledger.latestTime}`,
        ...ledger.snippets.slice(0, 2).map((snippet) =>
          locale === "he"
            ? `${snippet.name}, ${snippet.time}: ${snippet.textHe}`
            : `${snippet.name}, ${snippet.time}: ${snippet.textEn}`,
        ),
      ],
    },
    {
      id: "chat",
      kind: "chat",
      ground: GROUNDS[10]!,
      label: copy.chatYear,
      title: ledger.emoji[0]?.char ?? "✨",
      line:
        locale === "he"
          ? `${copy.mostLoved}: ${ledger.loved.quoteHe}`
          : `${copy.mostLoved}: ${ledger.loved.quoteEn}`,
      snippets: [
        locale === "he"
          ? `${ledger.loved.name} ב-${ledger.loved.channel}, על ${ledger.loved.aboutHe}.`
          : `${ledger.loved.name} in ${ledger.loved.channel}, about ${ledger.loved.aboutEn}.`,
        ledger.emoji
          .slice(0, 6)
          .map((item) => item.char)
          .join(" "),
      ],
    },
    {
      id: "award-1",
      kind: "award",
      ground: GROUNDS[11]!,
      label: locale === "he" ? ledger.awards[0]?.titleHe ?? "" : ledger.awards[0]?.titleEn ?? "",
      title: ledger.awards[0]?.name ?? "",
      line: locale === "he" ? ledger.awards[0]?.lineHe ?? "" : ledger.awards[0]?.lineEn ?? "",
      snippets: [],
    },
    {
      id: "award-2",
      kind: "award",
      ground: GROUNDS[12]!,
      label: locale === "he" ? ledger.awards[1]?.titleHe ?? "" : ledger.awards[1]?.titleEn ?? "",
      title: ledger.awards[1]?.name ?? "",
      line: locale === "he" ? ledger.awards[1]?.lineHe ?? "" : ledger.awards[1]?.lineEn ?? "",
      snippets: [],
    },
    {
      id: "wrap",
      kind: "wrap",
      ground: GROUNDS[13]!,
      label: copy.thatsWrap,
      title: copy.sameTime,
      line: copy.thankTeam,
      snippets: [copy.madeWith, name],
    },
  ];

  return cards;
}

export function cardFromHash(hash: string, length: number): number {
  const match = hash.match(/^#(\d+)$/);
  if (!match) return 0;
  const value = Number.parseInt(match[1] ?? "1", 10);
  if (!Number.isFinite(value)) return 0;
  return Math.min(length - 1, Math.max(0, value - 1));
}

import type { CompanyLedger } from "../lib/types";

export const ASHMERE: CompanyLedger = {
  id: "ashmere",
  name: "Ashmere Cloud",
  nameHe: "Ashmere Cloud",
  year: 2026,
  brandColor: "#c5d5b0",
  look: "soft",
  timezone: "Asia/Jerusalem",
  productUpdates: 1300,
  monthlyShape: [42, 51, 68, 74, 91, 110, 128, 119, 142, 156, 171, 148],
  monthlyUpdates: [42, 51, 68, 74, 91, 110, 128, 119, 142, 156, 171, 148],
  featureCount: 486,
  launches: [
    { en: "Harborlight regions", he: "אזורי Harborlight" },
    { en: "Quiet failover", he: "מעבר שקט לגיבוי" },
    { en: "Spend lantern", he: "פנס ההוצאות" },
    { en: "Team notebooks", he: "מחברות צוות" },
    { en: "Edge snapshots", he: "תמונות קצה" },
    { en: "Status rooms", he: "חדרי סטטוס" },
  ],
  aiShare: 61,
  aiModels: [
    { name: "Claude", commits: 420 },
    { name: "Cursor", commits: 210 },
    { name: "Copilot", commits: 96 },
    { name: "Gemini", commits: 54 },
  ],
  busiestDay: {
    iso: "2026-09-14",
    whyEn: "The day before Harborlight opened in three regions.",
    whyHe: "היום שלפני ש-Harborlight נפתח בשלושה אזורים.",
    builds: 188,
    commits: 246,
  },
  surprises: [
    {
      leadEn: "4 models",
      leadHe: "4 מודלים",
      lineEn: "Four AI models co-wrote the year's commits.",
      lineHe: "ארבעה מודלי AI כתבו יחד את הקומיטים של השנה.",
    },
    {
      leadEn: "hello, production",
      leadHe: "שלום, פרודקשן",
      lineEn: "The first update of the year shipped on 2 January.",
      lineHe: "העדכון הראשון של השנה יצא ב-2 בינואר.",
    },
    {
      leadEn: "#1000",
      leadHe: "#1000",
      lineEn: "Update #1000 belonged to Noa, from design.",
      lineHe: "עדכון #1000 היה של נועה, מהעיצוב.",
    },
  ],
  coffeesPerDay: 38,
  headcountStart: 11,
  headcountEnd: 34,
  milestones: [
    { monthEn: "Jan", monthHe: "ינו׳", textEn: "First paying team on Ashmere", textHe: "הצוות המשלם הראשון על Ashmere" },
    { monthEn: "Mar", monthHe: "מרץ", textEn: "Kitchen table to a Jaffa floor", textHe: "משולחן במטבח לקומה ביפו" },
    { monthEn: "Jun", monthHe: "יוני", textEn: "Quiet failover ships", textHe: "מעבר שקט לגיבוי יוצא" },
    { monthEn: "Sep", monthHe: "ספט׳", textEn: "Harborlight opens", textHe: "Harborlight נפתח" },
    { monthEn: "Nov", monthHe: "נוב׳", textEn: "Busiest shipping month", textHe: "חודש השילוח העמוס ביותר" },
    { monthEn: "Dec", monthHe: "דצמ׳", textEn: "Team of 34 closes the year", textHe: "צוות של 34 סוגר את השנה" },
  ],
  started: [
    {
      labelEn: "Team",
      labelHe: "צוות",
      fromEn: "11 people",
      fromHe: "11 אנשים",
      toEn: "34 people",
      toHe: "34 אנשים",
    },
    {
      labelEn: "Home",
      labelHe: "בית",
      fromEn: "A kitchen table",
      fromHe: "שולחן במטבח",
      toEn: "A floor in Jaffa",
      toHe: "קומה ביפו",
    },
    {
      labelEn: "Customers",
      labelHe: "לקוחות",
      fromEn: "4 design partners",
      fromHe: "4 שותפי עיצוב",
      toEn: "86 teams",
      toHe: "86 צוותים",
    },
    {
      labelEn: "Pace",
      labelHe: "קצב",
      fromEn: "42 updates in January",
      fromHe: "42 עדכונים בינואר",
      toEn: "171 in November",
      toHe: "171 בנובמבר",
    },
  ],
  lateMessages: 214,
  latestTime: "04:12",
  snippets: [
    {
      name: "Itai",
      time: "01:18",
      channel: "#harborlight",
      textEn: "Region two is green. Going to sleep.",
      textHe: "אזור שתיים ירוק. הולך לישון.",
    },
    {
      name: "Maya",
      time: "02:41",
      channel: "#ship",
      textEn: "The lantern chart finally matches finance.",
      textHe: "תרשים הפנס סוף סוף תואם לכספים.",
    },
    {
      name: "Noa",
      time: "04:12",
      channel: "#design",
      textEn: "One more pass on the empty state.",
      textHe: "עוד מעבר אחד על מצב הריק.",
    },
  ],
  emoji: [
    { char: "🔥", count: 1840 },
    { char: "💚", count: 1512 },
    { char: "🚀", count: 1290 },
    { char: "😂", count: 980 },
    { char: "👀", count: 744 },
    { char: "🙏", count: 610 },
  ],
  loved: {
    name: "Maya",
    channel: "#ship",
    aboutEn: "the Harborlight launch checklist",
    aboutHe: "צ'קליסט ההשקה של Harborlight",
    quoteEn: "We left the region quieter than we found it.",
    quoteHe: "השארנו את האזור שקט יותר ממה שמצאנו.",
  },
  awards: [
    {
      titleEn: "Builder of the Year",
      titleHe: "בונה השנה",
      name: "Itai",
      lineEn: "246 commits on the busiest day, and the failover that held.",
      lineHe: "246 קומיטים ביום העמוס, והגיבוי שהחזיק.",
    },
    {
      titleEn: "Launch Host",
      titleHe: "מארחת ההשקה",
      name: "Maya",
      lineEn: "Walked 86 customer teams through Harborlight week.",
      lineHe: "ליוותה 86 צוותי לקוחות בשבוע של Harborlight.",
    },
  ],
};

export const LUMEN: CompanyLedger = {
  id: "lumen",
  name: "Lumen Harbor",
  nameHe: "נמל לומן",
  year: 2026,
  brandColor: "#2f5bea",
  look: "mono",
  timezone: "Asia/Jerusalem",
  productUpdates: 486,
  monthlyShape: [18, 22, 29, 31, 36, 41, 48, 44, 52, 58, 61, 46],
  monthlyUpdates: [18, 22, 29, 31, 36, 41, 48, 44, 52, 58, 61, 46],
  featureCount: 172,
  launches: [
    { en: "Night charts", he: "תרשימי לילה" },
    { en: "Pilot berths", he: "רציפי פיילוט" },
    { en: "Quiet alerts", he: "התראות שקטות" },
    { en: "Crew notes", he: "הערות צוות" },
    { en: "Tide export", he: "ייצוא גאות" },
  ],
  aiShare: 44,
  aiModels: [
    { name: "Claude", commits: 140 },
    { name: "Copilot", commits: 88 },
    { name: "Cursor", commits: 41 },
  ],
  busiestDay: {
    iso: "2026-06-03",
    whyEn: "The morning the first pilot fleet went live.",
    whyHe: "הבוקר שבו צי הפיילוט הראשון עלה לאוויר.",
    builds: 74,
    commits: 91,
  },
  surprises: [
    {
      leadEn: "3 models",
      leadHe: "3 מודלים",
      lineEn: "Three AI models signed the year's commits.",
      lineHe: "שלושה מודלי AI חתמו על קומיטי השנה.",
    },
    {
      leadEn: "Tuesday",
      leadHe: "יום שלישי",
      lineEn: "Tuesday was the ship day of the year.",
      lineHe: "יום שלישי היה יום השילוח של השנה.",
    },
    {
      leadEn: "#500",
      leadHe: "#500",
      lineEn: "Update #500 landed on the pilot launch morning.",
      lineHe: "עדכון #500 נחת בבוקר השקת הפיילוט.",
    },
  ],
  coffeesPerDay: 16,
  headcountStart: 6,
  headcountEnd: 14,
  milestones: [
    { monthEn: "Feb", monthHe: "פבר׳", textEn: "First crew notebook", textHe: "מחברת הצוות הראשונה" },
    { monthEn: "Apr", monthHe: "אפר׳", textEn: "Night charts in beta", textHe: "תרשימי לילה בבטא" },
    { monthEn: "Jun", monthHe: "יוני", textEn: "Pilot fleet goes live", textHe: "צי הפיילוט עולה לאוויר" },
    { monthEn: "Sep", monthHe: "ספט׳", textEn: "Quiet alerts ship", textHe: "התראות שקטות יוצאות" },
    { monthEn: "Nov", monthHe: "נוב׳", textEn: "Busiest shipping month", textHe: "חודש השילוח העמוס ביותר" },
  ],
  started: [
    {
      labelEn: "Team",
      labelHe: "צוות",
      fromEn: "6 people",
      fromHe: "6 אנשים",
      toEn: "14 people",
      toHe: "14 אנשים",
    },
    {
      labelEn: "Home",
      labelHe: "בית",
      fromEn: "A borrowed desk",
      fromHe: "שולחן מושאל",
      toEn: "A room by the port",
      toHe: "חדר ליד הנמל",
    },
    {
      labelEn: "Customers",
      labelHe: "לקוחות",
      fromEn: "2 pilot crews",
      fromHe: "2 צוותי פיילוט",
      toEn: "19 fleets",
      toHe: "19 ציים",
    },
    {
      labelEn: "Pace",
      labelHe: "קצב",
      fromEn: "18 updates in January",
      fromHe: "18 עדכונים בינואר",
      toEn: "61 in November",
      toHe: "61 בנובמבר",
    },
  ],
  lateMessages: 67,
  latestTime: "03:28",
  snippets: [
    {
      name: "Yonatan",
      time: "00:52",
      channel: "#pilot",
      textEn: "Fleet three checked in on time.",
      textHe: "צי שלוש דיווח בזמן.",
    },
    {
      name: "Shira",
      time: "03:28",
      channel: "#charts",
      textEn: "Night chart labels are readable now.",
      textHe: "תוויות תרשים הלילה קריאות עכשיו.",
    },
  ],
  emoji: [
    { char: "⚓", count: 420 },
    { char: "🌙", count: 388 },
    { char: "✨", count: 301 },
    { char: "🙌", count: 244 },
    { char: "🧭", count: 190 },
    { char: "☕", count: 166 },
  ],
  loved: {
    name: "Shira",
    channel: "#pilot",
    aboutEn: "the first fleet check-in",
    aboutHe: "הדיווח הראשון של הצי",
    quoteEn: "Every berth answered before sunrise.",
    quoteHe: "כל רציף ענה לפני הזריחה.",
  },
  awards: [
    {
      titleEn: "Chart Keeper",
      titleHe: "שומרת התרשימים",
      name: "Shira",
      lineEn: "Drew the night charts the pilot crews actually used.",
      lineHe: "שרטטה את תרשימי הלילה שצוותי הפיילוט באמת השתמשו בהם.",
    },
    {
      titleEn: "Harbor Host",
      titleHe: "מארח הנמל",
      name: "Yonatan",
      lineEn: "Walked 19 fleets through their first week.",
      lineHe: "ליווה 19 ציים בשבוע הראשון שלהם.",
    },
  ],
};

export const PRESETS = [ASHMERE, LUMEN] as const;

export function cloneLedger(source: CompanyLedger): CompanyLedger {
  return structuredClone(source);
}

export function scaleMonthly(monthly: number[], total: number): number[] {
  const safeTotal = Math.max(0, Math.round(total));
  const sum = monthly.reduce((acc, value) => acc + value, 0);
  if (sum <= 0) {
    const even = Math.floor(safeTotal / 12);
    const next = Array.from({ length: 12 }, () => even);
    next[11] += safeTotal - even * 12;
    return next;
  }
  const scaled = monthly.map((value) => Math.round((value / sum) * safeTotal));
  const drift = safeTotal - scaled.reduce((acc, value) => acc + value, 0);
  scaled[scaled.length - 1] = Math.max(0, (scaled[scaled.length - 1] ?? 0) + drift);
  return scaled;
}

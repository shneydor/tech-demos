import { describe, expect, test } from "bun:test";
import { ASHMERE, LUMEN, scaleMonthly } from "../data/companies";
import { buildDeck, cardFromHash } from "./deck";
import { buildTheme, contrastRatio } from "./theme";

describe("company wrapped deck", () => {
  test("Ashmere Cloud ships a 14-card fictional 2026 story", () => {
    const deck = buildDeck(ASHMERE, "en");
    expect(deck).toHaveLength(14);
    expect(deck[0]?.line).toContain("Ashmere Cloud");
    expect(deck[0]?.snippets.join(" ")).toContain("Fictional example data");
    expect(deck[1]?.number).toBe(1300);
    expect(ASHMERE.monthlyUpdates.reduce((sum, value) => sum + value, 0)).toBe(1300);
    expect(scaleMonthly(ASHMERE.monthlyShape, 1).reduce((sum, value) => sum + value, 0)).toBe(1);
    const restored = scaleMonthly(ASHMERE.monthlyShape, 1500);
    expect(restored.reduce((sum, value) => sum + value, 0)).toBe(1500);
    expect(Math.max(...restored)).toBeLessThan(400);
  });

  test("editing a metric changes the matching card", () => {
    const edited = { ...ASHMERE, productUpdates: 1500, coffeesPerDay: 12, lateMessages: 9 };
    const deck = buildDeck(edited, "en");
    expect(deck[1]?.number).toBe(1500);
    expect(deck[6]?.number).toBe(12);
    expect(deck[9]?.number).toBe(9);
  });

  test("Hebrew deck uses Hebrew catalog copy", () => {
    const deck = buildDeck(LUMEN, "he");
    expect(deck[0]?.label).toBe("סיכום השנה");
    expect(deck[0]?.line).toContain("נמל לומן");
    expect(deck).toHaveLength(14);
  });

  test("hash opens a 1-based card", () => {
    expect(cardFromHash("#5", 14)).toBe(4);
    expect(cardFromHash("#99", 14)).toBe(13);
    expect(cardFromHash("", 14)).toBe(0);
  });

  test("monthly bars rescale to a new total", () => {
    const next = scaleMonthly(ASHMERE.monthlyUpdates, 650);
    expect(next.reduce((sum, value) => sum + value, 0)).toBe(650);
  });
});

describe("theme contrast", () => {
  test("a pale brand color still gets readable signature text", () => {
    const theme = buildTheme("soft", "#8a8a8a");
    const signature = theme.grounds.find((ground) => ground.name === "signature");
    expect(signature).toBeDefined();
    expect(contrastRatio(signature!.background, signature!.text)).toBeGreaterThanOrEqual(4.5);
  });

  test("preset grounds from the skill stay at WCAG AA for body text", () => {
    for (const look of ["pop", "mono", "soft"] as const) {
      const theme = buildTheme(look, look === "soft" ? "#c5d5b0" : look === "mono" ? "#2f5bea" : "#ffd84d");
      for (const ground of theme.grounds) {
        expect(contrastRatio(ground.background, ground.text)).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
});

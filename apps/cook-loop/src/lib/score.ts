export const DIMENSIONS = ["composition", "light", "color", "materials", "detail"] as const;

export type Dimension = (typeof DIMENSIONS)[number];

export const DIMENSION_LABEL: Record<Dimension, string> = {
  composition: "Composition",
  light: "Light",
  color: "Color",
  materials: "Materials",
  detail: "Detail",
};

export const BAR = 99.9;

export function median(values: number[]): number {
  if (values.length === 0) {
    throw new Error("median needs at least one score");
  }
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) {
    return sorted[mid]!;
  }
  return (sorted[mid - 1]! + sorted[mid]!) / 2;
}

export function spread(values: number[]): number {
  return Math.max(...values) - Math.min(...values);
}

/** The skill adds another critic when any dimension differs by more than 10. */
export function needsAnotherCritic(columns: number[][]): boolean {
  return columns.some((values) => values.length >= 2 && spread(values) > 10);
}

/**
 * The user's estimate is stored as a signed offset added to the median.
 * A gap of about minus 25 is an offset of -25. "None yet" is 0.
 */
export function calibrate(value: number, offset: number): number {
  return value + offset;
}

export function scoresByDimension(
  critics: { scores: Record<Dimension, number> }[],
): Record<Dimension, number[]> {
  const columns = {} as Record<Dimension, number[]>;
  for (const dimension of DIMENSIONS) {
    columns[dimension] = critics.map((critic) => critic.scores[dimension]);
  }
  return columns;
}

export function medianScores(
  critics: { scores: Record<Dimension, number> }[],
): Record<Dimension, number> {
  const columns = scoresByDimension(critics);
  const result = {} as Record<Dimension, number>;
  for (const dimension of DIMENSIONS) {
    result[dimension] = median(columns[dimension]);
  }
  return result;
}

export function barMet(values: Record<Dimension, number>, bar = BAR): boolean {
  return DIMENSIONS.every((dimension) => values[dimension] >= bar);
}

/**
 * Stop only when every dimension meets the bar by the calibrated median,
 * the time floor is reached (capped jobs have no floor), the stills are
 * approved, and the final file is checked.
 */
export function stopAllowsShip(input: {
  calibrated: Record<Dimension, number>;
  cappedJob: boolean;
  floorReached: boolean;
  stillsApproved: boolean;
  finalChecked: boolean;
  bar?: number;
}): boolean {
  const floorOk = input.cappedJob ? true : input.floorReached;
  return (
    barMet(input.calibrated, input.bar ?? BAR) &&
    floorOk &&
    input.stillsApproved &&
    input.finalChecked
  );
}

export function formatScore(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

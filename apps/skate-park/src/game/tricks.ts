export type FlipId = "kickflip" | "heelflip" | "shuvit";

export type FlipTrick = {
  id: FlipId;
  name: string;
  points: number;
  duration: number;
  /** Full turns around the board's length. */
  roll: number;
  /** Full turns around the vertical axis. */
  yaw: number;
};

export const FLIPS: Record<FlipId, FlipTrick> = {
  kickflip: { id: "kickflip", name: "Kickflip", points: 300, duration: 0.46, roll: 1, yaw: 0 },
  heelflip: { id: "heelflip", name: "Heelflip", points: 300, duration: 0.46, roll: -1, yaw: 0 },
  shuvit: { id: "shuvit", name: "360 Shuvit", points: 400, duration: 0.54, roll: 0, yaw: 1 },
};

export const POINTS = {
  ollie: 100,
  bigAir: 250,
  melon: 200,
  melonPerSecond: 400,
  grind: 150,
  grindPerSecond: 350,
  manual: 50,
  manualPerSecond: 180,
  deck: 500,
  deckSet: 5000,
};

export const COMBO_WINDOW = 2.4;
export const MAX_MULTIPLIER = 12;

/** Points for a spin of the given half turns: 180, 360, 540 and so on. */
export function spinPoints(halfTurns: number): number {
  return 200 * halfTurns + 50 * halfTurns * (halfTurns - 1);
}

export type ComboLink = { id: string; name: string; count: number };
export type Banked = { points: number; multiplier: number; total: number; links: ComboLink[] };

/**
 * One running combo. Each different trick raises the multiplier.
 * Repeating a trick still scores, but half as much each time.
 */
export class Combo {
  links: ComboLink[] = [];
  points = 0;
  timer = 0;

  get active(): boolean {
    return this.links.length > 0;
  }

  get multiplier(): number {
    return Math.min(MAX_MULTIPLIER, this.links.length);
  }

  get total(): number {
    return Math.round(this.points) * this.multiplier;
  }

  /** Adds a trick and returns the points it was worth. */
  add(id: string, name: string, points: number): number {
    const last = this.links.find((l) => l.id === id);
    const worth = Math.round(points / 2 ** (last?.count ?? 0));
    if (last) last.count += 1;
    else this.links.push({ id, name, count: 1 });
    this.points += worth;
    this.timer = COMBO_WINDOW;
    return worth;
  }

  /** Adds running points for a held trick such as a grind. */
  accrue(points: number): void {
    if (!this.active) return;
    this.points += points;
    this.timer = COMBO_WINDOW;
  }

  /** Counts down while the skater is rolling. Returns the payout when the window closes. */
  tick(dt: number, rolling: boolean): Banked | null {
    if (!this.active || !rolling) return null;
    this.timer -= dt;
    return this.timer <= 0 ? this.bank() : null;
  }

  bank(): Banked | null {
    if (!this.active) return null;
    const result = {
      points: Math.round(this.points),
      multiplier: this.multiplier,
      total: this.total,
      links: this.links,
    };
    this.drop();
    return result;
  }

  drop(): void {
    this.links = [];
    this.points = 0;
    this.timer = 0;
  }
}

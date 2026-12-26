import type { SimEvent } from "./physics";
import { Combo, POINTS, type Banked } from "./tricks";

export type GameMode = "run" | "free";
export type Phase = "title" | "playing" | "over";

export const RUN_SECONDS = 120;

export type Callout = { text: string; detail: string; tone: "trick" | "bank" | "bail" | "gold" };

export type RunStats = { banks: number; bestCombo: number; decks: number; bails: number };

type Store = Pick<Storage, "getItem" | "setItem">;

const bestKey = (mode: GameMode) => `skate-park:best:${mode}`;

const BAIL_TEXT = {
  flip: "Board was still spinning",
  sideways: "Landed sideways",
  balance: "Lost balance",
  wall: "Hit the wall",
};

/** Score, timer, and combo for one session. Fed by simulation events. */
export class Session {
  mode: GameMode = "run";
  phase: Phase = "title";
  score = 0;
  timeLeft = RUN_SECONDS;
  combo = new Combo();
  stats: RunStats = { banks: 0, bestCombo: 0, decks: 0, bails: 0 };
  newBest = false;
  callouts: Callout[] = [];
  private bests: Record<GameMode, number>;
  private store: Store | null;

  constructor(store: Store | null = null) {
    this.store = store;
    this.bests = { run: this.load("run"), free: this.load("free") };
  }

  get best(): number {
    return this.bests[this.mode];
  }

  /** The clock has run out but the last combo is still alive. */
  get overtime(): boolean {
    return this.phase === "playing" && this.mode === "run" && this.timeLeft <= 0;
  }

  start(mode: GameMode): void {
    this.mode = mode;
    this.phase = "playing";
    this.score = 0;
    this.timeLeft = RUN_SECONDS;
    this.combo.drop();
    this.stats = { banks: 0, bestCombo: 0, decks: 0, bails: 0 };
    this.newBest = false;
    this.callouts = [];
  }

  handle(event: SimEvent): void {
    if (this.phase !== "playing") return;
    if (event.type === "trick") {
      const worth = this.combo.add(event.id, event.name, event.points);
      if (event.id !== "ollie") this.say(event.name, `+${worth.toLocaleString("en-US")}`, "trick");
    } else if (event.type === "accrue") {
      this.combo.accrue(event.points);
    } else if (event.type === "collect") {
      this.stats.decks += 1;
      this.combo.add(`deck-${event.index}`, "Golden Deck", POINTS.deck);
      this.say("Golden Deck", `+${POINTS.deck}`, "gold");
      if (event.all) {
        this.combo.add("deck-set", "Full Set", POINTS.deckSet);
        this.say("All six decks", `+${POINTS.deckSet.toLocaleString("en-US")}`, "gold");
      }
    } else if (event.type === "bail") {
      this.stats.bails += 1;
      const lost = this.combo.total;
      this.combo.drop();
      this.say("Bail", lost > 0 ? `${BAIL_TEXT[event.reason]}. Lost ${lost.toLocaleString("en-US")}` : BAIL_TEXT[event.reason], "bail");
    }
  }

  /** `rolling` is true when he is on the ground and not balancing a manual. */
  tick(dt: number, rolling: boolean): void {
    if (this.phase !== "playing") return;
    if (this.mode === "run") this.timeLeft = Math.max(0, this.timeLeft - dt);
    const paid = this.overtime && rolling ? this.combo.bank() : this.combo.tick(dt, rolling);
    if (paid) this.pay(paid);
    if (this.overtime && !this.combo.active) this.phase = "over";
  }

  /** Drops the current combo without counting a bail, for a manual reset. */
  abandon(): void {
    this.combo.drop();
  }

  private pay(paid: Banked): void {
    this.score += paid.total;
    this.stats.banks += 1;
    this.stats.bestCombo = Math.max(this.stats.bestCombo, paid.total);
    this.say(
      `+${paid.total.toLocaleString("en-US")}`,
      `${paid.points.toLocaleString("en-US")} x ${paid.multiplier} banked`,
      "bank",
    );
    if (this.score <= this.bests[this.mode]) return;
    this.newBest = true;
    this.bests[this.mode] = this.score;
    try {
      this.store?.setItem(bestKey(this.mode), String(this.score));
    } catch {
      // Private browsing can refuse storage. The score still counts for this visit.
    }
  }

  private say(text: string, detail: string, tone: Callout["tone"]): void {
    this.callouts.push({ text, detail, tone });
  }

  private load(mode: GameMode): number {
    try {
      const value = Number(this.store?.getItem(bestKey(mode)));
      return Number.isFinite(value) && value > 0 ? value : 0;
    } catch {
      return 0;
    }
  }
}

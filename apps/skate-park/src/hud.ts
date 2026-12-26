import type { Skater } from "./game/physics";
import type { Callout, Session } from "./game/session";
import { COMBO_WINDOW } from "./game/tricks";
import type { Sound } from "./audio";

export type Screen = "loading" | "title" | "playing" | "paused" | "over";

export const $ = <T extends HTMLElement = HTMLElement>(id: string): T => {
  const node = document.getElementById(id);
  if (!node) throw new Error(`#${id} is missing from the page`);
  return node as T;
};

const number = (n: number) => Math.round(n).toLocaleString("en-US");
const CALLOUT_SECONDS = { trick: 1.1, bank: 1.7, bail: 1.6, gold: 1.3 };
/** Shortest time a callout stays up when another one is waiting. */
const CALLOUT_MIN = 0.4;
const SHOWN_LINKS = 5;

export class Hud {
  private text = new Map<string, string>();
  private callout = $("callout");
  private calloutLeft = 0;
  private calloutAge = 0;
  private queue: Callout[] = [];
  private shownScore = 0;

  constructor() {
    $("decks").innerHTML = "<i></i>".repeat(6);
  }

  setScreen(screen: Screen): void {
    document.body.dataset.screen = screen;
  }

  reset(): void {
    this.queue = [];
    this.calloutLeft = 0;
    this.shownScore = 0;
    this.callout.className = "callout";
  }

  toggleHelp(open = $("help").hidden): void {
    $("help").hidden = !open;
    $("help-button").setAttribute("aria-expanded", String(open));
  }

  setSound(sound: Sound): void {
    this.set("sound-button", sound.soundOn ? "Sound on" : "Sound off");
    this.set("beat-button", sound.beatOn ? "Beat on" : "Beat off");
    $("sound-button").setAttribute("aria-pressed", String(sound.soundOn));
    $("beat-button").setAttribute("aria-pressed", String(sound.beatOn));
  }

  showResults(session: Session): void {
    this.set("final-score", number(session.score));
    this.set("final-note", session.newBest ? "New best" : `Best ${number(session.best)}`);
    this.set("stat-combo", number(session.stats.bestCombo));
    this.set("stat-banks", number(session.stats.banks));
    this.set("stat-decks", number(session.stats.decks));
    this.set("stat-bails", number(session.stats.bails));
  }

  update(session: Session, sim: Skater, dt: number): void {
    this.shownScore += (session.score - this.shownScore) * (1 - Math.exp(-9 * dt));
    if (Math.abs(session.score - this.shownScore) < 1) this.shownScore = session.score;
    this.set("score", number(this.shownScore));
    this.set("best", number(session.best));

    const left = Math.ceil(session.timeLeft);
    const clock = session.mode === "free" ? "Free skate" : session.overtime ? "Last combo" : `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;
    this.set("timer", clock);
    $("timer").classList.toggle("words", session.mode === "free" || session.overtime);
    $("timer").classList.toggle("low", session.mode === "run" && left <= 10);
    sim.collected.forEach((found, i) => $("decks").children[i].classList.toggle("found", found));

    const kmh = sim.speed * 3.6;
    this.set("speed", String(Math.round(kmh)));
    $("speed-bar").style.transform = `scaleX(${Math.min(1, kmh / 55).toFixed(3)})`;

    const { combo } = session;
    $("combo").classList.toggle("on", combo.active);
    if (combo.active) {
      this.set("combo-points", number(combo.points));
      this.set("combo-mult", String(combo.multiplier));
      const names = combo.links.map((l) => (l.count > 1 ? `${l.name} x${l.count}` : l.name));
      const hidden = names.length - SHOWN_LINKS;
      this.set("combo-links", (hidden > 0 ? [`${hidden} more`, ...names.slice(-SHOWN_LINKS)] : names).join(" + "));
      $("fuse").style.transform = `scaleX(${Math.max(0, combo.timer / COMBO_WINDOW).toFixed(3)})`;
    }

    const balancing = sim.mode === "grind" || sim.manual;
    $("balance").classList.toggle("on", balancing);
    // Positive balance falls to his right, which is the right side of the screen.
    if (balancing) ($("balance").firstElementChild as HTMLElement).style.transform = `rotate(${(sim.balance * 62).toFixed(1)}deg)`;

    this.queue.push(...session.callouts.splice(0));
    this.calloutLeft -= dt;
    this.calloutAge += dt;
    const next = this.queue[0];
    if (next && (this.calloutLeft <= 0 || this.calloutAge > CALLOUT_MIN || next.tone === "bail")) {
      this.queue.shift();
      this.show(next);
    } else if (this.calloutLeft <= 0) this.callout.classList.remove("on");
  }

  private show(c: Callout): void {
    const [title, detail] = this.callout.children;
    title.textContent = c.text;
    detail.textContent = c.detail;
    this.callout.className = `callout ${c.tone}`;
    // Reading layout restarts the entrance animation.
    void this.callout.offsetWidth;
    this.callout.classList.add("on");
    this.calloutLeft = CALLOUT_SECONDS[c.tone];
    this.calloutAge = 0;
  }

  private set(id: string, value: string): void {
    if (this.text.get(id) === value) return;
    this.text.set(id, value);
    $(id).textContent = value;
  }
}

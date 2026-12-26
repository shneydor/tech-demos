import { DECKS, HALF_X, HALF_Z, QP_LIP, RAILS, SPAWN, sampleGround, type Ground, type Vec3 } from "./park";
import { contactOnRail, findSnap, railDirection, railPoint, type RailContact } from "./rails";
import { FLIPS, POINTS, spinPoints, type FlipId, type FlipTrick } from "./tricks";

export const STEP = 1 / 120;
export const GRAVITY = 15;
export const PUSH_SPEED = 10.5;
export const MAX_SPEED = 16;
export const OLLIE_MIN = 5;
export const OLLIE_MAX = 7.4;
export const CHARGE_TIME = 0.55;
export const BAIL_TIME = 1.35;
export const DECK_RADIUS = 1.35;
/** Pause before a full set of Golden Decks comes back. */
export const DECK_RESPAWN = 4;

const TAU = Math.PI * 2;
/** Tallest step the wheels roll over. Anything higher is a wall. */
const STEP_UP = 0.32;
const COYOTE = 0.18;
const MARGIN = 0.45;

export type Controls = {
  push: boolean;
  brake: boolean;
  /** -1 right, 1 left, matching the sign of a heading change. */
  steer: number;
  ollie: boolean;
  grind: boolean;
};

export const IDLE: Controls = { push: false, brake: false, steer: 0, ollie: false, grind: false };

export type Mode = "ground" | "air" | "grind" | "bail";
export type BailReason = "flip" | "sideways" | "balance" | "wall";

export type SimEvent =
  | { type: "push" }
  | { type: "pop"; power: number }
  | { type: "launch"; vert: boolean }
  | { type: "flip"; id: FlipId }
  | { type: "trick"; id: string; name: string; points: number }
  | { type: "accrue"; points: number }
  | { type: "land"; impact: number; airTime: number }
  | { type: "grindStart"; rail: string }
  | { type: "grindEnd" }
  | { type: "collect"; index: number; all: boolean }
  | { type: "bonk"; impact: number }
  | { type: "bail"; reason: BailReason }
  | { type: "recover" };

export function wrapAngle(a: number): number {
  const r = (((a + Math.PI) % TAU) + TAU) % TAU;
  return r - Math.PI;
}

const approach = (from: number, to: number, rate: number, dt: number) => from + (to - from) * (1 - Math.exp(-rate * dt));
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The whole skater: position, velocity, trick state, and pickups. Knows nothing about rendering. */
export class Skater {
  pos: Vec3 = { x: 0, y: 0, z: 0 };
  vel: Vec3 = { x: 0, y: 0, z: 0 };
  heading = 0;
  mode: Mode = "ground";
  ground: Ground = sampleGround(0, 0);

  /** Smoothed steering, used for turning and for the banked pose. */
  steer = 0;
  sliding = false;
  charge = 0;
  charging = false;
  pushPhase = 0;

  airTime = 0;
  vert = false;
  popped = false;
  /** Rotation added by the player in the air. */
  spin = 0;
  peak = 0;
  takeoff = 0;

  flip: { trick: FlipTrick; t: number } | null = null;
  queued: FlipId | null = null;
  grabbing = false;
  grabTime = 0;

  grind: { contact: RailContact; dir: 1 | -1; speed: number; pose: "fifty" | "five" | "board" } | null = null;
  manual = false;
  /** -1 to 1. Going past either end is a bail. */
  balance = 0;

  bailTime = 0;
  /** Visual offsets that ease back to zero after a snap or a landing. */
  yawOffset = 0;
  posOffset: Vec3 = { x: 0, y: 0, z: 0 };

  collected = DECKS.map(() => false);
  events: SimEvent[] = [];

  private vertHeading = 0;
  private skipRail: string | null = null;
  private skipTime = 0;
  private manualTime = 0;
  private wobble = 0;
  private respawn = 0;
  private wasCharging = false;
  private random: () => number;

  constructor(random: () => number = Math.random) {
    this.random = random;
    this.reset();
  }

  get speed(): number {
    return Math.hypot(this.vel.x, this.vel.y, this.vel.z);
  }

  reset(): void {
    const g = sampleGround(SPAWN.x, SPAWN.z);
    this.pos = { x: SPAWN.x, y: g.h, z: SPAWN.z };
    this.heading = SPAWN.heading;
    this.settle(g);
  }

  resetDecks(): void {
    this.collected = DECKS.map(() => false);
    this.respawn = 0;
  }

  /** Pops off the ground or a rail. Also allowed for a moment after rolling off an edge. */
  ollie(charge: number): boolean {
    const late = this.mode === "air" && !this.popped && this.airTime < COYOTE;
    if (this.mode !== "ground" && this.mode !== "grind" && !late) return false;
    const power = clamp(charge, 0, 1);
    const pop = OLLIE_MIN + (OLLIE_MAX - OLLIE_MIN) * power;
    if (this.mode === "grind") this.leaveRail(0);
    this.endManual();
    const steep = this.steepness();
    if (this.mode === "ground") this.takeOff(this.climbingQuarter());
    // Near the lip the ramp already throws him up, so the pop adds less.
    const share = this.vert ? 1 - 0.55 * clamp(steep / 1.1, 0, 1) : 1;
    this.vel.y = Math.max(this.vel.y, 0) * (this.vert ? 1 : 0.8) + pop * share;
    if (this.vert) this.aimVert();
    this.popped = true;
    this.events.push({ type: "pop", power });
    this.events.push({ type: "trick", id: "ollie", name: "Ollie", points: POINTS.ollie });
    return true;
  }

  /** Starts a flip in the air. On the ground or a rail it pops first. */
  trick(id: FlipId): void {
    if (this.mode === "bail") return;
    if (this.mode !== "air" && !this.ollie(Math.max(0.45, this.charge))) return;
    this.charging = false;
    this.charge = 0;
    if (this.flip) {
      this.queued = id;
      return;
    }
    this.endGrab();
    this.flip = { trick: FLIPS[id], t: 0 };
    this.events.push({ type: "flip", id });
  }

  step(input: Controls, dt = STEP): void {
    this.steer = approach(this.steer, this.mode === "bail" ? 0 : input.steer, 9, dt);
    this.yawOffset = approach(this.yawOffset, 0, 9, dt);
    this.posOffset.x = approach(this.posOffset.x, 0, 14, dt);
    this.posOffset.y = approach(this.posOffset.y, 0, 14, dt);
    this.posOffset.z = approach(this.posOffset.z, 0, 14, dt);
    if (this.skipTime > 0 && (this.skipTime -= dt) <= 0) this.skipRail = null;

    this.updateCharge(input, dt);
    if (this.mode === "ground") this.stepGround(input, dt);
    else if (this.mode === "air") this.stepAir(input, dt);
    else if (this.mode === "grind") this.stepGrind(input, dt);
    else this.stepBail(dt);

    if (this.mode !== "bail") this.collect();
    if (this.respawn > 0 && (this.respawn -= dt) <= 0) this.resetDecks();
  }

  private updateCharge(input: Controls, dt: number): void {
    const released = this.wasCharging && !input.ollie;
    const pressed = input.ollie && !this.wasCharging;
    this.wasCharging = input.ollie;
    if (this.mode === "bail") {
      this.charging = false;
      this.charge = 0;
      return;
    }
    if (pressed) {
      this.charging = true;
      this.charge = 0;
    }
    if (this.charging && input.ollie) this.charge = Math.min(1, this.charge + dt / CHARGE_TIME);
    if (released && this.charging) {
      this.ollie(this.charge);
      this.charging = false;
      this.charge = 0;
    }
  }

  private steepness(): number {
    return Math.acos(clamp(this.ground.ny, -1, 1));
  }

  /** Heading up a curved end ramp, where leaving the surface should bring him back to it. */
  private climbingQuarter(): boolean {
    const { solid, ny } = this.ground;
    return solid?.kind === "quarter" && ny < 0.94 && this.vel.z * solid.dir > 0.5;
  }

  private stepGround(input: Controls, dt: number): void {
    const g = this.ground;
    const fx = Math.sin(this.heading);
    const fz = Math.cos(this.heading);
    const into = fx * g.nx + fz * g.nz;
    const f = normalize({ x: fx - g.nx * into, y: -g.ny * into, z: fz - g.nz * into });
    const r = { x: g.ny * f.z - g.nz * f.y, y: g.nz * f.x - g.nx * f.z, z: g.nx * f.y - g.ny * f.x };
    let along = this.vel.x * f.x + this.vel.y * f.y + this.vel.z * f.z;
    let across = this.vel.x * r.x + this.vel.y * r.y + this.vel.z * r.z;

    this.sliding = input.brake && Math.abs(input.steer) > 0.3 && along > 3.5;
    const pushing = input.push && !input.brake && !this.manual && !this.charging;
    if (pushing && along < PUSH_SPEED) along += (2.5 + 6.5 * (1 - Math.max(0, along) / PUSH_SPEED)) * dt;
    if (pushing && along > 0.5) {
      this.pushPhase += dt / 0.8;
      if (this.pushPhase >= 1) {
        this.pushPhase -= 1;
        this.events.push({ type: "push" });
      }
    } else this.pushPhase = 0;
    if (input.brake) along = Math.max(Math.min(along, 0), along - (this.sliding ? 5 : 12) * dt);
    // Curved ramps bleed less speed than real ones, so a normal run-up reaches the air.
    along -= GRAVITY * (g.solid?.kind === "quarter" ? 0.7 : 1) * f.y * dt;
    along -= Math.sign(along) * Math.min(Math.abs(along), (0.35 + 0.008 * along * along) * dt);
    along = clamp(along, -MAX_SPEED, MAX_SPEED);
    across = (across - GRAVITY * r.y * 0.35 * dt) * Math.exp(-(this.sliding ? 2.2 : 11) * dt);

    if (along < -0.35) {
      this.heading = wrapAngle(this.heading + Math.PI);
      this.yawOffset = wrapAngle(this.yawOffset + Math.PI);
    }

    const pace = Math.abs(along);
    const rate = this.sliding ? 3.6 : 2.9 - 1.1 * clamp(pace / MAX_SPEED, 0, 1);
    this.heading = wrapAngle(this.heading + this.steer * rate * (this.manual ? 0.35 : 1) * dt * clamp(pace / 1.2, 0.35, 1));

    this.vel = { x: f.x * along + r.x * across, y: f.y * along + r.y * across, z: f.z * along + r.z * across };
    this.stepManual(input, dt);
    if (this.mode !== "ground") return;

    const next = { x: this.pos.x + this.vel.x * dt, y: this.pos.y + this.vel.y * dt, z: this.pos.z + this.vel.z * dt };
    this.keepInside(next);
    this.blockSteps(next);
    if (this.mode !== "ground") return;

    const under = sampleGround(next.x, next.z);
    const drop = next.y - under.h;
    const steep = this.steepness();
    const overLip = steep > 1 && this.climbingQuarter() && under.ny > 0.96;
    if (overLip || drop > 0.012 + this.speed * dt * 0.12) {
      this.pos = next;
      // Straight kickers feel flat without a little extra lift off the lip.
      if (steep > 0.3 && steep < 0.6 && this.vel.y > 1.5) this.vel.y *= 1.3;
      this.takeOff(overLip);
      this.events.push({ type: "launch", vert: this.vert });
      return;
    }
    const pre = this.speed;
    this.pos = { x: next.x, y: under.h, z: next.z };
    this.ground = under;
    // Bend the velocity to follow the new surface without losing pace in a transition.
    const vn = this.vel.x * under.nx + this.vel.y * under.ny + this.vel.z * under.nz;
    this.vel = { x: this.vel.x - under.nx * vn, y: this.vel.y - under.ny * vn, z: this.vel.z - under.nz * vn };
    const post = this.speed;
    if (post > 0.01) this.scaleVelocity(pre / post);
  }

  private stepManual(input: Controls, dt: number): void {
    const flat = this.ground.ny > 0.96;
    if (input.grind && !this.manual && flat && this.speed > 2.5 && !this.charging) {
      this.manual = true;
      this.manualTime = 0;
      this.balance = 0;
      this.wobble = this.random() < 0.5 ? -1 : 1;
      return;
    }
    if (!this.manual) return;
    if (!input.grind || this.speed < 1.2) {
      this.endManual();
      return;
    }
    const before = this.manualTime;
    this.manualTime += dt;
    if (before < 0.25 && this.manualTime >= 0.25)
      this.events.push({ type: "trick", id: "manual", name: "Manual", points: POINTS.manual });
    else if (this.manualTime > 0.25) this.events.push({ type: "accrue", points: POINTS.manualPerSecond * dt });
    this.tip(input.steer, 0.32 + this.manualTime * 0.08, 1.1, dt);
  }

  private endManual(): void {
    this.manual = false;
    if (this.mode !== "grind") this.balance = 0;
  }

  /** Unstable balance: it drifts away from the middle and steering pulls it back. */
  private tip(steer: number, drift: number, gain: number, dt: number): void {
    const lean = Math.abs(this.balance) > 0.05 ? this.balance : this.wobble * 0.3;
    this.balance += (lean * gain + this.wobble * drift * 0.5) * dt - steer * 2.4 * dt;
    if (Math.abs(this.balance) > 1) this.bail("balance");
  }

  private takeOff(vert: boolean): void {
    this.mode = "air";
    this.endManual();
    this.airTime = 0;
    this.popped = false;
    this.spin = 0;
    this.sliding = false;
    this.takeoff = this.pos.y;
    this.peak = this.pos.y;
    this.flip = null;
    this.queued = null;
    this.grabbing = false;
    this.grabTime = 0;
    this.vert = vert;
    this.vertHeading = this.heading;
    if (!vert) return;
    this.vel.x *= 0.8;
    this.aimVert();
  }

  /** Leaves the lip with just enough drift to come back down on the curve. */
  private aimVert(): void {
    const side = Math.sign(this.pos.z);
    const time = (2 * Math.max(this.vel.y, 1)) / GRAVITY;
    this.pos.z = side * Math.min(Math.abs(this.pos.z), QP_LIP - 0.05);
    this.vel.z = (-side * 0.75) / time;
    this.vertHeading = Math.atan2(clamp(this.vel.x, -4, 4), -side * 6);
  }

  private stepAir(input: Controls, dt: number): void {
    this.airTime += dt;
    this.vel.y -= GRAVITY * dt;

    if (this.vert) {
      const turn = wrapAngle(this.vertHeading - (this.heading - this.spin));
      const left = Math.max(0.12, (this.vel.y + Math.sqrt(Math.max(0, this.vel.y ** 2 + 2 * GRAVITY * (this.pos.y - 1.4)))) / GRAVITY);
      this.heading = wrapAngle(this.heading + turn * Math.min(1, (dt / left) * 1.7));
    }
    if (Math.abs(input.steer) > 0.1) {
      const turn = this.steer * 7.2 * dt;
      this.spin += turn;
      this.heading = wrapAngle(this.heading + turn);
    } else {
      // Hands off: settle on the nearest half turn so a short tap never ruins a landing.
      const target = Math.round(this.spin / Math.PI) * Math.PI;
      const turn = (target - this.spin) * (1 - Math.exp(-10 * dt));
      this.spin += turn;
      this.heading = wrapAngle(this.heading + turn);
    }

    if (this.flip) {
      this.flip.t += dt / this.flip.trick.duration;
      if (this.flip.t >= 1) this.finishFlip();
    }
    if (input.grind && !this.flip && this.airTime > 0.12) {
      this.grabbing = true;
      this.grabTime += dt;
    } else if (this.grabbing) this.endGrab();

    const next = { x: this.pos.x + this.vel.x * dt, y: this.pos.y + this.vel.y * dt, z: this.pos.z + this.vel.z * dt };
    this.keepInside(next);
    if (this.vert) next.z = clamp(next.z, -QP_LIP + 0.02, QP_LIP - 0.02);

    let under = sampleGround(next.x, next.z);
    if (under.h - next.y > STEP_UP && sampleGround(this.pos.x, this.pos.z).h < under.h - STEP_UP) {
      this.blockSteps(next);
      under = sampleGround(next.x, next.z);
    }
    this.pos = next;
    this.peak = Math.max(this.peak, next.y);

    const contact = this.flip && this.flip.t < 0.7 ? null : findSnap(RAILS, this.pos, this.vel, { assist: input.grind }, this.skipRail);
    if (contact) {
      this.lockOn(contact, input);
      return;
    }
    if (this.pos.y <= under.h) this.land(under);
  }

  private finishFlip(): void {
    if (!this.flip) return;
    const { id, name, points } = this.flip.trick;
    this.events.push({ type: "trick", id, name, points });
    this.flip = null;
    if (this.queued) {
      const next = this.queued;
      this.queued = null;
      this.trick(next);
    }
  }

  private endGrab(): void {
    if (this.grabbing && this.grabTime > 0.18)
      this.events.push({
        type: "trick",
        id: "melon",
        name: "Melon",
        points: Math.round(POINTS.melon + POINTS.melonPerSecond * this.grabTime),
      });
    this.grabbing = false;
    this.grabTime = 0;
  }

  /** Pays out spins, grabs, and height, or bails when the board is not under the feet. */
  private settleTricks(travel: number | null): boolean {
    if (this.flip) {
      if (this.flip.t < 0.82) {
        this.bail("flip");
        return false;
      }
      this.queued = null;
      this.finishFlip();
    }
    if (travel !== null) {
      const off = Math.abs(wrapAngle(this.heading - travel));
      if (off > 1.08 && off < Math.PI - 1.08) {
        this.bail("sideways");
        return false;
      }
    }
    this.endGrab();
    const halves = Math.round(Math.abs(this.spin) / Math.PI);
    if (halves > 0)
      this.events.push({ type: "trick", id: `spin-${halves}`, name: `${halves * 180} Spin`, points: spinPoints(halves) });
    if (this.peak - Math.max(this.takeoff, 0) > 1.9)
      this.events.push({ type: "trick", id: "big-air", name: "Big Air", points: POINTS.bigAir });
    this.spin = 0;
    return true;
  }

  private land(under: Ground): void {
    const vn = this.vel.x * under.nx + this.vel.y * under.ny + this.vel.z * under.nz;
    const flat = { x: this.vel.x - under.nx * vn, y: this.vel.y - under.ny * vn, z: this.vel.z - under.nz * vn };
    const moving = Math.hypot(flat.x, flat.z) > 1.2;
    const travel = this.vert ? this.vertHeading : moving ? Math.atan2(flat.x, flat.z) : null;
    this.pos.y = under.h;
    if (!this.settleTricks(travel)) return;
    if (travel !== null) {
      this.yawOffset = wrapAngle(this.heading - travel);
      this.heading = travel;
    }
    const { airTime } = this;
    this.vel = flat;
    this.ground = under;
    this.mode = "ground";
    this.vert = false;
    this.events.push({ type: "land", impact: Math.max(0, -vn), airTime });
  }

  private lockOn(contact: RailContact, input: Controls): void {
    const d = railDirection(contact.rail);
    const along = this.vel.x * d.x + this.vel.z * d.z;
    const dir = along >= 0 ? 1 : -1;
    const travel = Math.atan2(d.x * dir, d.z * dir);
    const across = Math.abs(wrapAngle(this.heading - travel));
    const sideways = across > 0.7 && across < Math.PI - 0.7;
    if (!this.settleTricks(null)) return;
    const pose = sideways ? "board" : input.grind ? "five" : "fifty";
    this.posOffset = {
      x: this.posOffset.x + this.pos.x - contact.point.x,
      y: this.posOffset.y + this.pos.y - contact.point.y,
      z: this.posOffset.z + this.pos.z - contact.point.z,
    };
    this.yawOffset = wrapAngle(this.heading - travel);
    this.heading = travel;
    this.mode = "grind";
    this.vert = false;
    this.balance = 0;
    this.wobble = this.random() < 0.5 ? -1 : 1;
    this.grind = { contact, dir, speed: Math.max(4.5, Math.hypot(this.vel.x, this.vel.z)), pose };
    this.pos = { ...contact.point };
    const name = { board: "Boardslide", five: "5-0 Grind", fifty: "50-50 Grind" }[pose];
    this.events.push({ type: "grindStart", rail: contact.rail.id });
    this.events.push({ type: "trick", id: `grind-${pose}`, name, points: POINTS.grind });
  }

  private stepGrind(input: Controls, dt: number): void {
    const grind = this.grind;
    if (!grind) return;
    const { rail, length } = grind.contact;
    const d = railDirection(rail);
    grind.speed = clamp(grind.speed - GRAVITY * d.y * grind.dir * 0.7 * dt - 0.5 * dt, 3.5, MAX_SPEED);
    grind.contact.s += grind.speed * grind.dir * dt;
    this.vel = { x: d.x * grind.dir * grind.speed, y: d.y * grind.dir * grind.speed, z: d.z * grind.dir * grind.speed };
    this.events.push({ type: "accrue", points: POINTS.grindPerSecond * dt });
    if (grind.contact.s <= 0 || grind.contact.s >= length) {
      this.pos = railPoint(rail, clamp(grind.contact.s, 0, length));
      // Connected ledges carry the grind across the join instead of popping off it.
      const joined = RAILS.find((other) => {
        if (other.id === rail.id) return false;
        const c = contactOnRail(other, { x: this.pos.x, y: this.pos.y, z: this.pos.z + d.z * grind.dir * 0.02 });
        return c !== null && c.lateral < 0.05 && Math.abs(c.dy) < 0.1;
      });
      const c = joined && contactOnRail(joined, { ...this.pos, z: this.pos.z + d.z * grind.dir * 0.02 });
      if (c) {
        grind.contact = c;
        return;
      }
      this.leaveRail(1.4);
      return;
    }
    this.pos = railPoint(rail, grind.contact.s);
    // Holding grind steadies the board. Without it the wobble grows.
    if (input.grind) this.balance = approach(this.balance, 0, 4, dt);
    else this.tip(input.steer, 0.3, 0.8, dt);
  }

  private leaveRail(hop: number): void {
    const grind = this.grind;
    if (!grind) return;
    this.skipRail = grind.contact.rail.id;
    this.skipTime = 0.45;
    this.grind = null;
    this.balance = 0;
    this.takeOff(false);
    this.vel.y = Math.max(this.vel.y, 0) + hop;
    this.events.push({ type: "grindEnd" });
  }

  private bail(reason: BailReason): void {
    if (this.mode === "grind") this.events.push({ type: "grindEnd" });
    this.mode = "bail";
    this.bailTime = BAIL_TIME;
    this.flip = null;
    this.queued = null;
    this.grabbing = false;
    this.grabTime = 0;
    this.grind = null;
    this.manual = false;
    this.vert = false;
    this.sliding = false;
    this.events.push({ type: "bail", reason });
  }

  private stepBail(dt: number): void {
    this.bailTime -= dt;
    this.vel.y -= GRAVITY * dt;
    const drag = Math.exp(-2.6 * dt);
    this.vel.x *= drag;
    this.vel.z *= drag;
    const next = { x: this.pos.x + this.vel.x * dt, y: this.pos.y + this.vel.y * dt, z: this.pos.z + this.vel.z * dt };
    this.keepInside(next);
    this.blockSteps(next);
    const under = sampleGround(next.x, next.z);
    if (next.y <= under.h) {
      next.y = under.h;
      this.vel.y = 0;
    }
    this.pos = next;
    this.ground = under;
    if (this.bailTime <= 0) {
      this.settle(under);
      this.events.push({ type: "recover" });
    }
  }

  private settle(g: Ground): void {
    this.pos.y = g.h;
    this.ground = g;
    this.vel = { x: 0, y: 0, z: 0 };
    this.mode = "ground";
    this.steer = 0;
    this.sliding = false;
    this.charge = 0;
    this.charging = false;
    this.pushPhase = 0;
    this.airTime = 0;
    this.vert = false;
    this.popped = false;
    this.spin = 0;
    this.flip = null;
    this.queued = null;
    this.grabbing = false;
    this.grabTime = 0;
    this.grind = null;
    this.manual = false;
    this.balance = 0;
    this.bailTime = 0;
    this.yawOffset = 0;
    this.posOffset = { x: 0, y: 0, z: 0 };
    this.skipRail = null;
    this.skipTime = 0;
  }

  private keepInside(next: Vec3): void {
    const limitX = HALF_X - MARGIN;
    const limitZ = HALF_Z - MARGIN;
    if (Math.abs(next.x) > limitX) {
      const impact = Math.abs(this.vel.x);
      next.x = Math.sign(next.x) * limitX;
      this.hitWall("x", impact);
    }
    if (Math.abs(next.z) > limitZ) {
      const impact = Math.abs(this.vel.z);
      next.z = Math.sign(next.z) * limitZ;
      this.hitWall("z", impact);
    }
  }

  /** Stops the move on whichever axis runs into a step too tall to roll over. */
  private blockSteps(next: Vec3): void {
    const reach = this.pos.y + STEP_UP;
    const tall = (x: number, z: number) => {
      const g = sampleGround(x, z);
      const here = sampleGround(this.pos.x, this.pos.z);
      return g.h > Math.max(reach, next.y + STEP_UP) && g.h - here.h > STEP_UP;
    };
    if (!tall(next.x, next.z)) return;
    if (!tall(next.x, this.pos.z)) {
      next.z = this.pos.z;
      this.hitWall("z", Math.abs(this.vel.z));
    } else if (!tall(this.pos.x, next.z)) {
      next.x = this.pos.x;
      this.hitWall("x", Math.abs(this.vel.x));
    } else {
      next.x = this.pos.x;
      next.z = this.pos.z;
      this.hitWall("x", Math.abs(this.vel.x));
      this.hitWall("z", Math.abs(this.vel.z));
    }
  }

  private hitWall(axis: "x" | "z", impact: number): void {
    this.vel[axis] *= -0.25;
    if (this.mode === "bail" || impact < 0.8) return;
    if (this.mode === "ground" && impact > 8.5) {
      this.bail("wall");
      return;
    }
    this.events.push({ type: "bonk", impact });
    if (this.mode !== "ground") return;
    const flat = Math.hypot(this.vel.x, this.vel.z);
    if (flat < 0.4) return;
    const travel = Math.atan2(this.vel.x, this.vel.z);
    this.yawOffset = wrapAngle(this.yawOffset + this.heading - travel);
    this.heading = travel;
  }

  private collect(): void {
    for (let i = 0; i < DECKS.length; i++) {
      if (this.collected[i]) continue;
      const d = DECKS[i];
      if (Math.hypot(d.x - this.pos.x, d.y - (this.pos.y + 0.9), d.z - this.pos.z) > DECK_RADIUS) continue;
      this.collected[i] = true;
      const all = this.collected.every(Boolean);
      if (all) this.respawn = DECK_RESPAWN;
      this.events.push({ type: "collect", index: i, all });
    }
  }

  private scaleVelocity(k: number): void {
    this.vel.x *= k;
    this.vel.y *= k;
    this.vel.z *= k;
  }
}

function normalize(v: Vec3): Vec3 {
  const len = Math.hypot(v.x, v.y, v.z) || 1;
  return { x: v.x / len, y: v.y / len, z: v.z / len };
}

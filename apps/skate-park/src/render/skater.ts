import * as THREE from "three";
import { BAIL_TIME, type Skater } from "../game/physics";
import { buildRig, solveKnee, type BoneName, type SkaterParts } from "./rig";

const ease = (t: number) => t * t * (3 - 2 * t);
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** Poses the rider and board from the simulation state. */
export class SkaterView {
  root = new THREE.Group();
  private tilt = new THREE.Group();
  private boardPivot = new THREE.Group();
  private riderPivot = new THREE.Group();
  private parts: SkaterParts;
  private up = new THREE.Vector3(0, 1, 0);
  private crouch = 0.15;
  private crouchVel = 0;
  private tuck = 0;
  private nose = 0;
  private twist = 0;
  private roll = 0;
  private slide = 0;
  private airborne = 0;

  constructor(source: THREE.Mesh) {
    this.parts = buildRig(source);
    const board = new THREE.Mesh(this.parts.board, source.material);
    board.castShadow = board.receiveShadow = true;
    this.boardPivot.position.copy(this.parts.boardCenter);
    this.boardPivot.rotation.order = "YXZ";
    this.boardPivot.add(board);
    this.parts.rider.castShadow = true;
    this.riderPivot.add(this.parts.rider);
    this.tilt.add(this.boardPivot, this.riderPivot);
    this.root.add(this.tilt);
  }

  /** Squash from a landing. */
  land(impact: number): void {
    this.crouchVel += Math.min(9, impact * 1.1);
  }

  pop(): void {
    this.crouchVel -= 7;
    this.nose = 0.55;
  }

  update(sim: Skater, position: THREE.Vector3, time: number, dt: number): void {
    const follow = (from: number, to: number, rate: number) => from + (to - from) * (1 - Math.exp(-rate * dt));
    const air = sim.mode === "air";
    const grind = sim.mode === "grind";
    const bailed = sim.mode === "bail";

    this.airborne = follow(this.airborne, air ? 1 : 0, 10);
    const n = sim.ground;
    const normal = air || grind || bailed ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(n.nx, n.ny, n.nz);
    // In quarter-pipe air he stays tipped with the ramp, so the landing lines up.
    if (air && sim.vert) normal.set(0, 0.55, -Math.sign(position.z) * 0.5).normalize();
    this.up.lerp(normal, 1 - Math.exp(-(air ? 4.5 : 20) * dt)).normalize();

    this.root.position.copy(position);
    const heading = sim.heading + sim.yawOffset;
    this.root.quaternion
      .setFromUnitVectors(new THREE.Vector3(0, 1, 0), this.up)
      .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), heading));

    const target = bailed ? 0.5 : air ? 0.42 : grind ? 0.5 : 0.16 + sim.charge * 0.62 + (sim.sliding ? 0.3 : 0) + (sim.manual ? 0.2 : 0);
    const goal = sim.charging ? 0.3 + sim.charge * 0.55 : target;
    this.crouchVel += ((goal - this.crouch) * 170 - this.crouchVel * 17) * dt;
    this.crouch = Math.min(1.05, Math.max(0, this.crouch + this.crouchVel * dt));

    const flipping = sim.flip !== null;
    this.tuck = follow(this.tuck, sim.grabbing ? 1 : flipping ? 0.55 : air ? 0.3 : 0, 12);
    const noseGoal = sim.manual ? 0.24 - sim.balance * 0.12 : grind && sim.grind?.pose === "five" ? 0.2 : air ? sim.vel.y * 0.028 : 0;
    this.nose = follow(this.nose, noseGoal, 9);
    this.slide = follow(this.slide, sim.sliding ? Math.sign(sim.steer) : 0, 9);
    const wobble = grind || sim.manual ? sim.balance * 0.4 : 0;
    const lean = -sim.steer * (air ? 0.12 : 0.34 * clamp01(sim.speed / 6)) - wobble;
    this.roll = follow(this.roll, lean, 12);
    this.twist = follow(this.twist, sim.steer * 0.35 + (sim.grabbing ? -0.5 : 0), 9);

    this.tilt.rotation.set(0, this.slide * 0.75, this.roll);
    const boardslide = grind && sim.grind?.pose === "board" ? Math.PI / 2 : 0;
    this.tilt.rotation.y += boardslide;
    this.tilt.position.y = grind ? -0.055 : this.tuck * 0.12;

    const board = this.boardPivot;
    const c = this.parts.boardCenter;
    board.position.set(c.x, c.y, c.z);
    board.rotation.set(-this.nose, 0, 0);
    if (sim.flip) {
      const t = ease(clamp01(sim.flip.t));
      board.rotation.z = -sim.flip.trick.roll * t * Math.PI * 2;
      board.rotation.y = sim.flip.trick.yaw * t * Math.PI * 2;
      board.rotation.x *= 1 - Math.sin(Math.PI * t);
      board.position.y -= Math.sin(Math.PI * t) * 0.07;
    } else if (sim.manual) board.position.y += Math.sin(this.nose) * 0.2;
    if (sim.grabbing) board.rotation.z = -0.35 * this.tuck;

    const push = sim.pushPhase > 0 && sim.pushPhase < 0.62 && !sim.charging ? sim.pushPhase / 0.62 : 0;
    this.poseRider(sim, push, time);
    this.poseBail(sim);
  }

  private poseRider(sim: Skater, push: number, time: number): void {
    const { bones, rest } = this.parts;
    const flipGap = sim.flip ? Math.sin(Math.PI * clamp01(sim.flip.t)) * 0.2 : 0;
    const breathe = Math.sin(time * 2.1) * 0.006;
    const c = this.crouch + (push > 0 ? 0.18 * Math.sin(Math.PI * push) : 0);

    // He faces -x, so bending forward leans that way while the hips sit back over +x.
    const hips = rest.hips.clone().add(new THREE.Vector3(0.13 * c, -0.36 * c + breathe + this.tuck * 0.06, 0));
    const bow = 0.12 + c * 0.62 + (sim.grabbing ? 0.25 : 0);
    const lean = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), bow);
    const turn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), 0.32 + this.twist);
    const chestTurn = lean.clone().multiply(turn);

    bones.hips.position.copy(hips);
    bones.hips.quaternion.setFromAxisAngle(new THREE.Vector3(0, 0, 1), bow * 0.45);
    const waist = rest.chest.clone().sub(rest.hips).applyQuaternion(bones.hips.quaternion).add(hips);
    bones.chest.position.copy(waist);
    bones.chest.quaternion.copy(chestTurn);
    const neck = rest.head.clone().sub(rest.chest).applyQuaternion(chestTurn).add(waist);
    bones.head.position.copy(neck);
    // Eyes stay on the direction of travel while the shoulders stay side-on.
    bones.head.quaternion
      .setFromAxisAngle(new THREE.Vector3(0, 0, 1), bow * 0.3)
      .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), 1.05 + this.twist * 0.8));

    this.poseLeg("F", hips, flipGap, 0);
    this.poseLeg("B", hips, flipGap, push);
  }

  private poseLeg(side: "F" | "B", hips: THREE.Vector3, gap: number, push: number): void {
    const { bones, rest } = this.parts;
    const name = (part: string) => `${part}${side}` as BoneName;
    const thighRest = rest[name("thigh")];
    const kneeRest = rest[name("shin")];
    const footRest = rest[name("foot")];

    const hip = thighRest.clone().sub(rest.hips).applyQuaternion(bones.hips.quaternion).add(hips);
    const pitch = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -this.nose);
    const pivot = this.boardPivot.position;
    const foot = footRest.clone().sub(this.parts.boardCenter).applyQuaternion(pitch).add(pivot);
    foot.y = Math.max(foot.y, footRest.y - 0.12) + gap;
    if (push > 0) {
      // Back foot steps off the board, sweeps the ground, and steps on again.
      const swing = Math.sin(Math.PI * push);
      foot.x -= swing * 0.2;
      foot.y -= Math.min(1, swing * 1.6) * 0.155;
      foot.z += Math.cos(Math.PI * push) * 0.3 * swing - swing * 0.12;
    }
    const knee = solveKnee(
      hip,
      foot,
      thighRest.distanceTo(kneeRest),
      kneeRest.distanceTo(footRest),
      new THREE.Vector3(-1, 0.1, side === "F" ? 0.35 : -0.35),
    );
    const aim = (from: THREE.Vector3, to: THREE.Vector3, a: THREE.Vector3, b: THREE.Vector3) =>
      new THREE.Quaternion().setFromUnitVectors(to.clone().sub(from).normalize(), b.clone().sub(a).normalize());
    bones[name("thigh")].position.copy(hip);
    bones[name("thigh")].quaternion.copy(aim(thighRest, kneeRest, hip, knee));
    bones[name("shin")].position.copy(knee);
    bones[name("shin")].quaternion.copy(aim(kneeRest, footRest, knee, foot));
    bones[name("foot")].position.copy(foot);
    bones[name("foot")].quaternion.copy(push > 0 ? new THREE.Quaternion() : pitch);
  }

  /** A quick tumble off the front of the board, then back on his feet. */
  private poseBail(sim: Skater): void {
    const rider = this.riderPivot;
    if (sim.mode !== "bail") {
      rider.position.set(0, 0, 0);
      rider.rotation.set(0, 0, 0);
      this.root.visible = true;
      return;
    }
    const t = 1 - sim.bailTime / BAIL_TIME;
    const fall = ease(clamp01(t / 0.24)) * (1 - ease(clamp01((t - 0.74) / 0.26)));
    rider.rotation.set(fall * 0.25, fall * 0.5, fall * 1.42);
    rider.position.set(fall * -0.15, fall * 0.12, fall * 0.35);
    const away = clamp01(t / 0.5) * (1 - ease(clamp01((t - 0.78) / 0.2)));
    this.boardPivot.position.z += away * 1.5;
    this.boardPivot.position.x += away * 0.5;
    this.boardPivot.rotation.set(0, away * 2.4, clamp01(1 - t / 0.45) * 5 * (t > 0 ? 1 : 0));
    this.root.visible = t < 0.72 || Math.floor(t * 34) % 2 === 0;
  }
}

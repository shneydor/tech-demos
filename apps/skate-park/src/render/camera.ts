import * as THREE from "three";
import { HALF_X, HALF_Z, sampleGround } from "../game/park";
import { wrapAngle, type Skater } from "../game/physics";

/** Where he waits behind the title. */
export const TITLE_SPOT = { x: -0.6, y: 1.2, z: -1.2, heading: 0.35 };

/** Chase camera for play, slow orbit for the title. */
export class CameraRig {
  camera = new THREE.PerspectiveCamera(58, 1, 0.25, 400);
  private yaw = 0;
  private eye = new THREE.Vector3();
  private look = new THREE.Vector3();
  private shake = 0;
  private portrait = false;
  /** Side-on view held while he is above a quarter pipe. */
  private vertYaw: number | null = null;

  resize(width: number, height: number): void {
    this.camera.aspect = width / height;
    this.portrait = height > width;
    this.camera.updateProjectionMatrix();
  }

  kick(amount: number): void {
    this.shake = Math.min(0.35, this.shake + amount);
  }

  snap(sim: Skater, position: THREE.Vector3): void {
    this.yaw = sim.heading;
    this.place(sim, position, this.eye, this.look);
  }

  private place(sim: Skater, p: THREE.Vector3, eye: THREE.Vector3, look: THREE.Vector3): void {
    const fast = Math.min(1, sim.speed / 13);
    const back = (this.portrait ? 6 : 4.3) + fast * 0.9;
    eye.set(p.x - Math.sin(this.yaw) * back, p.y + 1.95, p.z - Math.cos(this.yaw) * back);
    eye.x = THREE.MathUtils.clamp(eye.x, -HALF_X + 0.5, HALF_X - 0.5);
    eye.z = THREE.MathUtils.clamp(eye.z, -HALF_Z + 0.5, HALF_Z - 0.5);
    eye.y = Math.max(eye.y, sampleGround(eye.x, eye.z).h + 0.9);
    look.set(p.x + Math.sin(this.yaw) * 1.6, p.y + 1.15, p.z + Math.cos(this.yaw) * 1.6);
  }

  chase(sim: Skater, position: THREE.Vector3, dt: number): void {
    // In the air the view holds its line, so spins read as spins.
    const steady = sim.mode === "air" || sim.mode === "bail";
    if (sim.mode === "air" && sim.vert) {
      // Behind him there is only wall, so swing round to the open side of the park.
      const side = (position.x >= 0 ? 1 : -1) * Math.sign(position.z);
      this.vertYaw ??= this.yaw + side * 1.05;
      this.yaw = wrapAngle(this.yaw + wrapAngle(this.vertYaw - this.yaw) * (1 - Math.exp(-3.2 * dt)));
    } else this.vertYaw = null;
    if (!steady) this.yaw = wrapAngle(this.yaw + wrapAngle(sim.heading - this.yaw) * (1 - Math.exp(-3.6 * dt)));
    const eye = new THREE.Vector3();
    const look = new THREE.Vector3();
    this.place(sim, position, eye, look);
    this.eye.lerp(eye, 1 - Math.exp(-9 * dt));
    this.look.lerp(look, 1 - Math.exp(-14 * dt));
    this.shake *= Math.exp(-7 * dt);
    const s = this.shake;
    this.camera.position.set(this.eye.x + (Math.random() - 0.5) * s, this.eye.y + (Math.random() - 0.5) * s, this.eye.z);
    this.camera.lookAt(this.look);
    const fov = (this.portrait ? 66 : 57) + Math.min(1, sim.speed / 14) * 9;
    this.setFov(this.camera.fov + (fov - this.camera.fov) * (1 - Math.exp(-4 * dt)));
  }

  /** Slow drift around the waiting rider, framed between the title and the deck card. */
  orbit(time: number): void {
    const a = -2.3 + Math.sin(time * 0.13) * 0.32;
    const r = this.portrait ? 6.4 : 5.6;
    const { x, y, z } = TITLE_SPOT;
    this.camera.position.set(x + Math.sin(a) * r, y + 1 + Math.sin(time * 0.17) * 0.15, z + Math.cos(a) * r);
    this.camera.lookAt(x, y + (this.portrait ? 0.1 : 1.12), z);
    // Slide the picture sideways so he stands in the gap between the text and the card.
    const shift = this.portrait ? 0 : this.camera.aspect > 1.45 ? 0.04 : 0.2;
    this.camera.rotateY(shift * ((this.camera.fov * Math.PI) / 180) * this.camera.aspect);
    this.setFov(this.portrait ? 60 : 46);
  }

  private setFov(fov: number): void {
    this.camera.fov = fov;
    this.camera.updateProjectionMatrix();
  }
}

import * as THREE from "three";

type Style = { additive: boolean; count: number };

/** Fixed pool of camera-facing particles. */
class Pool {
  points: THREE.Points;
  private next = 0;
  private position: Float32Array;
  private look: Float32Array;
  private color: Float32Array;
  private vel: Float32Array;
  private life: Float32Array;
  private count: number;

  constructor({ additive, count }: Style) {
    this.count = count;
    this.position = new Float32Array(count * 3).fill(-50);
    this.color = new Float32Array(count * 3);
    this.look = new Float32Array(count * 2);
    this.vel = new Float32Array(count * 3);
    /** Remaining life, starting life, gravity, starting size. */
    this.life = new Float32Array(count * 4);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(this.position, 3));
    g.setAttribute("color", new THREE.BufferAttribute(this.color, 3));
    g.setAttribute("look", new THREE.BufferAttribute(this.look, 2));
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      uniforms: { scale: { value: 600 } },
      vertexShader: /* glsl */ `
        attribute vec3 color;
        attribute vec2 look;
        uniform float scale;
        varying vec4 vColor;
        void main() {
          vColor = vec4(color, look.y);
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = min(90.0, look.x * scale / max(0.1, -mv.z));
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        varying vec4 vColor;
        void main() {
          float d = length(gl_PointCoord - 0.5) * 2.0;
          float a = (1.0 - smoothstep(0.1, 1.0, d)) * vColor.a;
          if (a < 0.01) discard;
          gl_FragColor = vec4(vColor.rgb, a);
          #include <colorspace_fragment>
        }`,
    });
    this.points = new THREE.Points(g, m);
    this.points.frustumCulled = false;
  }

  spawn(p: THREE.Vector3, v: THREE.Vector3, color: THREE.Color, size: number, life: number, gravity: number): void {
    const i = this.next;
    this.next = (i + 1) % this.count;
    this.position.set([p.x, p.y, p.z], i * 3);
    this.vel.set([v.x, v.y, v.z], i * 3);
    this.color.set([color.r, color.g, color.b], i * 3);
    this.life.set([life, life, gravity, size], i * 4);
  }

  update(dt: number, viewportHeight: number, fov: number, fade: number, grow: number): void {
    const material = this.points.material as THREE.ShaderMaterial;
    material.uniforms.scale.value = viewportHeight / (2 * Math.tan((fov * Math.PI) / 360));
    for (let i = 0; i < this.count; i++) {
      const left = this.life[i * 4];
      if (left <= 0) {
        this.look[i * 2 + 1] = 0;
        continue;
      }
      this.life[i * 4] = left - dt;
      this.vel[i * 3 + 1] -= this.life[i * 4 + 2] * dt;
      for (let k = 0; k < 3; k++) this.position[i * 3 + k] += this.vel[i * 3 + k] * dt;
      const t = Math.max(0, left - dt) / this.life[i * 4 + 1];
      this.look[i * 2] = this.life[i * 4 + 3] * (1 + (1 - t) * grow);
      this.look[i * 2 + 1] = t * fade;
    }
    const { attributes } = this.points.geometry;
    for (const name of ["position", "color", "look"]) attributes[name].needsUpdate = true;
  }
}

const rand = (spread: number) => (Math.random() - 0.5) * 2 * spread;

export class Effects {
  group = new THREE.Group();
  private sparks = new Pool({ additive: true, count: 420 });
  private dust = new Pool({ additive: false, count: 140 });
  private light = new THREE.PointLight(0xffa640, 0, 7, 2);
  private carry = 0;

  constructor() {
    this.group.add(this.sparks.points, this.dust.points, this.light);
  }

  grind(p: THREE.Vector3, vel: THREE.Vector3, dt: number): void {
    this.carry += dt * 240;
    const hot = new THREE.Color();
    while (this.carry >= 1) {
      this.carry -= 1;
      hot.setHSL(0.06 + Math.random() * 0.08, 1, 0.55 + Math.random() * 0.3);
      const back = -0.15 - Math.random() * 0.4;
      const v = new THREE.Vector3(vel.x * back + rand(1.6), 1 + Math.random() * 2.8, vel.z * back + rand(1.6));
      const from = p.clone().add(new THREE.Vector3(rand(0.08), 0.02, rand(0.3)));
      this.sparks.spawn(from, v, hot, 0.022 + Math.random() * 0.036, 0.25 + Math.random() * 0.4, 11);
    }
    this.light.position.set(p.x, p.y + 0.25, p.z);
    this.light.intensity = 9 + Math.random() * 7;
  }

  burst(p: THREE.Vector3, color: number, count: number, speed: number): void {
    const c = new THREE.Color(color);
    for (let i = 0; i < count; i++) {
      const v = new THREE.Vector3(rand(1), rand(1), rand(1)).normalize().multiplyScalar(speed * (0.4 + Math.random() * 0.6));
      this.sparks.spawn(p.clone(), v, c, 0.045 + Math.random() * 0.05, 0.5 + Math.random() * 0.4, 3);
    }
  }

  puff(p: THREE.Vector3, count: number, spread: number): void {
    const c = new THREE.Color(0xd9c4ae);
    for (let i = 0; i < count; i++)
      this.dust.spawn(
        p.clone().add(new THREE.Vector3(rand(0.25), 0.05, rand(0.25))),
        new THREE.Vector3(rand(spread), 0.3 + Math.random() * 0.5, rand(spread)),
        c,
        0.16 + Math.random() * 0.14,
        0.4 + Math.random() * 0.35,
        0.2,
      );
  }

  update(dt: number, viewportHeight: number, fov: number, grinding: boolean): void {
    if (!grinding) this.light.intensity = 0;
    this.sparks.update(dt, viewportHeight, fov, 1, -0.5);
    this.dust.update(dt, viewportHeight, fov, 0.4, 1.8);
  }
}

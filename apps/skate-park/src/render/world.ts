import * as THREE from "three";
import { mergeGeometries, toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";
import { BOOMBOX, DECKS, HALF_X, HALF_Z, QP_HEIGHT, QP_LIP, QP_RUN, RAILS, SOLIDS, WALL_HEIGHT, type Solid } from "../game/park";
import { fitToSize, type Assets } from "./assets";
import { createSky, SUN_DIRECTION } from "./sky";

const INK = 0x10242c;
const TEAL = 0x3fc2ba;
const ORANGE = 0xf58a2c;
const CORAL = 0xf47c5e;
const GOLD = 0xffc23d;

/** Projects texture coordinates from world position, so tiles line up across every surface. */
function worldUV(source: THREE.BufferGeometry, tile: number, offsetY = 0): THREE.BufferGeometry {
  const g = source.index ? source.toNonIndexed() : source;
  const p = g.getAttribute("position");
  const uv = new Float32Array(p.count * 2);
  const [a, b, c, n] = [0, 1, 2, 3].map(() => new THREE.Vector3());
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i);
    b.fromBufferAttribute(p, i + 1);
    c.fromBufferAttribute(p, i + 2);
    n.crossVectors(b.clone().sub(a), c.clone().sub(a)).normalize();
    const flat = Math.abs(n.y) > 0.3;
    const len = Math.hypot(n.x, n.z) || 1;
    [a, b, c].forEach((v, k) => {
      uv[(i + k) * 2] = (flat ? v.x : (v.x * n.z - v.z * n.x) / len) / tile;
      uv[(i + k) * 2 + 1] = (flat ? -v.z : v.y + offsetY) / tile;
    });
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return g;
}

/** Extrudes a side profile, given as [z, y] points, across the park from x0 to x1. */
function extrudeX(profile: [number, number][], x0: number, x1: number): THREE.BufferGeometry {
  const shape = new THREE.Shape(profile.map(([z, y]) => new THREE.Vector2(-z, y)));
  const g = new THREE.ExtrudeGeometry(shape, { depth: x1 - x0, bevelEnabled: false });
  g.rotateY(Math.PI / 2);
  g.translate(x0, 0, 0);
  return g;
}

function boxAt(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0);
  g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  return g;
}

function solidGeometry(s: Solid): THREE.BufferGeometry {
  if (s.kind === "box") return boxAt(s.x0, s.x1, 0, s.h, s.z0, s.z1);
  if (s.kind === "wedge") {
    const profile: [number, number][] = [[s.z0, 0]];
    if (s.h0 > 0) profile.push([s.z0, s.h0]);
    if (s.h1 > 0) profile.push([s.z1, s.h1]);
    profile.push([s.z1, 0]);
    return extrudeX(profile, s.x0, s.x1);
  }
  const steps = 28;
  const curve: [number, number][] = [];
  for (let i = 0; i <= steps; i++) {
    const angle = (Math.asin(QP_RUN / s.radius) * i) / steps;
    curve.push([s.start + s.dir * Math.sin(angle) * s.radius, s.radius * (1 - Math.cos(angle))]);
  }
  const back = s.dir * (HALF_Z + 0.2);
  return extrudeX([...curve, [back, s.height], [back, 0]], s.x0, s.x1);
}

function stairs(): THREE.BufferGeometry {
  const s = SOLIDS.find((o) => o.id === "stairs");
  if (s?.kind !== "wedge") throw new Error("Stairs are missing from the park");
  const count = 7;
  const run = (s.z1 - s.z0) / count;
  const rise = s.h0 / count;
  return mergeGeometries(
    Array.from({ length: count }, (_, i) =>
      boxAt(s.x0, s.x1, 0, s.h0 - rise * (i + 0.5), s.z0 + run * i, s.z0 + run * (i + 1)),
    ),
  );
}

/** Thin painted band lying on a slope or a flat top. */
function stripe(x0: number, x1: number, z0: number, z1: number, h0: number, h1: number): THREE.BufferGeometry {
  const lift = 0.012;
  const g = new THREE.BufferGeometry();
  const quad = [x0, h0 + lift, z0, x0, h1 + lift, z1, x1, h1 + lift, z1, x0, h0 + lift, z0, x1, h1 + lift, z1, x1, h0 + lift, z0];
  g.setAttribute("position", new THREE.Float32BufferAttribute(quad, 3));
  g.computeVertexNormals();
  return g;
}

function cylinderBetween(a: THREE.Vector3, b: THREE.Vector3, r: number, segments = 12): THREE.BufferGeometry {
  const dir = b.clone().sub(a);
  const g = new THREE.CylinderGeometry(r, r, dir.length(), segments);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize()));
  const mid = a.clone().add(b).multiplyScalar(0.5);
  g.translate(mid.x, mid.y, mid.z);
  return g;
}

/** Outline of a skateboard deck, `width` by `height`, with the art mapped across it. */
function deckPanel(texture: THREE.Texture, width: number, height: number): THREE.Mesh {
  const w = width / 2;
  const h = height / 2;
  const cap = height * 0.15;
  const shape = new THREE.Shape();
  shape.moveTo(-w, -h + cap);
  shape.lineTo(-w, h - cap);
  shape.ellipse(w, 0, w, cap, Math.PI, 0, true, 0);
  shape.lineTo(w, -h + cap);
  shape.ellipse(-w, 0, w, cap, 0, Math.PI, true, 0);
  const g = new THREE.ExtrudeGeometry(shape, { depth: 0.08, bevelEnabled: false, curveSegments: 20 });
  const p = g.getAttribute("position");
  const uv = g.getAttribute("uv");
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) / width) * 0.965 + 0.5, (p.getY(i) / height) * 0.985 + 0.5);
  const art = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.45 });
  const edge = new THREE.MeshStandardMaterial({ color: 0xc9935a, roughness: 0.7 });
  const mesh = new THREE.Mesh(g, [art, edge]);
  mesh.castShadow = true;
  return mesh;
}

function palmGeometry(): { trunk: THREE.BufferGeometry; crown: THREE.BufferGeometry } {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.15, 3.2, 0),
    new THREE.Vector3(0.55, 6.4, 0),
    new THREE.Vector3(1.2, 9.2, 0),
  ]);
  const trunk = new THREE.TubeGeometry(curve, 14, 0.2, 7);
  const fronds: THREE.BufferGeometry[] = [];
  const count = 13;
  for (let i = 0; i < count; i++) {
    const length = 3 + (i % 3) * 0.35;
    const segments = 7;
    const g = new THREE.PlaneGeometry(length, 0.95, segments, 2);
    const p = g.getAttribute("position");
    const rise = i % 2 ? 0.5 : 1.15;
    for (let k = 0; k < p.count; k++) {
      const t = p.getX(k) / length + 0.5;
      const side = p.getY(k);
      const width = Math.sin(Math.PI * Math.min(1, t * 0.92 + 0.08)) * (k % 2 ? 1 : 0.62);
      p.setXYZ(k, t * length, rise * t * 1.6 - t * t * 3.1 - Math.abs(side) * 0.55, side * width);
    }
    g.rotateY((i / count) * Math.PI * 2 + (i % 2) * 0.2);
    g.translate(1.2, 9.15, 0);
    g.computeVertexNormals();
    fronds.push(g);
  }
  return { trunk, crown: mergeGeometries(fronds) };
}

function glowTexture(): THREE.Texture {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d");
  if (ctx) {
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "rgba(255,214,120,.85)");
    g.addColorStop(0.35, "rgba(255,180,60,.28)");
    g.addColorStop(1, "rgba(255,160,40,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export class World {
  scene = new THREE.Scene();
  private sun = new THREE.DirectionalLight(0xffbf7a, 4.6);
  private decks: { group: THREE.Group; board: THREE.Object3D; shown: number }[] = [];
  private boombox = new THREE.Group();
  private speakerGlow: THREE.Sprite;

  constructor(assets: Assets, renderer: THREE.WebGLRenderer) {
    const { scene } = this;
    const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    for (const t of [assets.concrete, assets.graffiti, assets.deck]) t.anisotropy = anisotropy;
    for (const t of [assets.concrete, assets.graffiti]) t.wrapS = t.wrapT = THREE.RepeatWrapping;

    const sky = createSky(assets.sky);
    const pmrem = new THREE.PMREMGenerator(renderer);
    const skyOnly = new THREE.Scene();
    skyOnly.add(sky);
    scene.environment = pmrem.fromScene(skyOnly, 0.02, 0.1, 400).texture;
    scene.environmentIntensity = 0.42;
    pmrem.dispose();
    scene.add(sky);
    scene.fog = new THREE.Fog(0xe98a55, 60, 190);

    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.03;
    this.sun.shadow.radius = 3;
    const cam = this.sun.shadow.camera;
    cam.left = cam.bottom = -19;
    cam.right = cam.top = 19;
    cam.near = 1;
    cam.far = 90;
    scene.add(this.sun, this.sun.target, new THREE.HemisphereLight(0xb9cbe8, 0xcfa27a, 1.35));

    this.buildPark(assets);
    this.buildRails();
    this.buildSurroundings(assets);
    this.speakerGlow = this.buildBoombox(assets.boombox);
    this.buildDecks(assets.skateboard);
  }

  private add(geometry: THREE.BufferGeometry, material: THREE.Material, cast = true): THREE.Mesh {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    this.scene.add(mesh);
    return mesh;
  }

  private buildPark(assets: Assets): void {
    const concrete = (color: number, roughness = 0.86) =>
      new THREE.MeshStandardMaterial({ map: assets.concrete, color, roughness });
    const floor = new THREE.PlaneGeometry(HALF_X * 2, HALF_Z * 2).rotateX(-Math.PI / 2);
    this.add(worldUV(floor, 9), concrete(0xe9e4da), false);

    const paint: Record<string, number> = { "kicker-a": CORAL, "kicker-b": TEAL };
    const plain: THREE.BufferGeometry[] = [];
    const strip = (g: THREE.BufferGeometry) => {
      const flat = g.index ? g.toNonIndexed() : g;
      for (const name of Object.keys(flat.attributes)) if (name !== "position") flat.deleteAttribute(name);
      return flat;
    };
    for (const s of SOLIDS) {
      if (s.id === "boombox") continue;
      const g = strip(s.id === "stairs" ? stairs() : solidGeometry(s));
      if (paint[s.id]) this.add(toCreasedNormals(worldUV(g, 5), 0.4), concrete(paint[s.id], 0.7));
      else plain.push(g);
    }
    this.add(toCreasedNormals(worldUV(mergeGeometries(plain), 6), 0.4), concrete(0xfffaf0));

    const top = 1.2;
    const bands = (list: THREE.BufferGeometry[], color: number) => {
      const m = concrete(color, 0.65);
      m.polygonOffset = true;
      m.polygonOffsetFactor = -4;
      m.polygonOffsetUnits = -8;
      this.add(worldUV(mergeGeometries(list.map(strip)), 4), m, false).geometry.computeVertexNormals();
    };
    bands([stripe(-2.6, -2.2, -7, -3, 0, top), stripe(-2.6, -2.2, -3, 3, top, top), stripe(-2.6, -2.2, 3, 7, top, 0)], ORANGE);
    bands([stripe(1.9, 2.6, -3, 3, 1.65, 1.65), stripe(1.9, 2.6, 3, 7, 1.65, 0.45)], TEAL);
    bands([stripe(7, 7.35, -14, -9, 0, 1.4), stripe(10.65, 11, -14, -9, 0, 1.4), stripe(7, 11, -4.35, -4, 1.4, 1.4)], CORAL);
    bands(
      [-1, 1].flatMap((side) => [
        stripe(-HALF_X, HALF_X, side * 26.2 - 0.12, side * 26.2 + 0.12, 0, 0),
        stripe(-HALF_X, HALF_X, side * 25.7 - 0.06, side * 25.7 + 0.06, 0, 0),
      ]),
      TEAL,
    );
    bands([stripe(-14.9, -14.6, -13, -1, 0.5, 0.5), stripe(14.6, 14.9, 3, 15, 0.5, 0.5)], ORANGE);

    const wallMaterial = new THREE.MeshStandardMaterial({ map: assets.graffiti, color: 0xd6cdc6, roughness: 0.85 });
    const t = 0.4;
    const y = WALL_HEIGHT;
    const walls = [
      boxAt(-HALF_X - t, -HALF_X, 0, y, -HALF_Z - t, HALF_Z + t),
      boxAt(HALF_X, HALF_X + t, 0, y, -HALF_Z - t, HALF_Z + t),
      boxAt(-HALF_X - t, HALF_X + t, 0, y + 1.4, HALF_Z, HALF_Z + t),
      boxAt(-HALF_X - t, HALF_X + t, 0, y + 1.4, -HALF_Z - t, -HALF_Z),
    ].map(strip);
    const wall = this.add(worldUV(mergeGeometries(walls), 7, 0.9), wallMaterial);
    wall.geometry.computeVertexNormals();
    const cap = new THREE.MeshStandardMaterial({ color: INK, roughness: 0.6 });
    const c = 0.5;
    this.add(
      mergeGeometries([
        boxAt(-HALF_X - c, -HALF_X + 0.06, y, y + 0.16, -HALF_Z, HALF_Z),
        boxAt(HALF_X - 0.06, HALF_X + c, y, y + 0.16, -HALF_Z, HALF_Z),
        boxAt(-HALF_X - c, HALF_X + c, y + 1.4, y + 1.56, HALF_Z - 0.06, HALF_Z + c),
        boxAt(-HALF_X - c, HALF_X + c, y + 1.4, y + 1.56, -HALF_Z - c, -HALF_Z + 0.06),
      ]),
      cap,
    );

    for (const side of [-1, 1])
      for (const z of [-19, 19]) {
        const panel = deckPanel(assets.deck, 1.13, 4.3);
        panel.position.set(side * (HALF_X - 0.12), WALL_HEIGHT / 2, z);
        panel.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
        this.scene.add(panel);
      }
  }

  private buildRails(): void {
    const steel = new THREE.MeshStandardMaterial({ color: 0xd8dde0, metalness: 0.85, roughness: 0.28 });
    const pipes: THREE.BufferGeometry[] = [];
    for (const side of [-1, 1])
      pipes.push(
        cylinderBetween(
          new THREE.Vector3(-HALF_X, QP_HEIGHT - 0.03, side * QP_LIP),
          new THREE.Vector3(HALF_X, QP_HEIGHT - 0.03, side * QP_LIP),
          0.07,
        ),
      );
    this.add(mergeGeometries(pipes), steel);

    RAILS.filter((r) => r.style === "round").forEach((rail, i) => {
      const a = new THREE.Vector3(rail.a.x, rail.a.y - 0.05, rail.a.z);
      const b = new THREE.Vector3(rail.b.x, rail.b.y - 0.05, rail.b.z);
      const parts = [cylinderBetween(a, b, 0.055)];
      const posts = i === 0 ? 5 : 3;
      for (let k = 0; k < posts; k++) {
        const p = a.clone().lerp(b, 0.04 + (0.92 * k) / (posts - 1));
        parts.push(cylinderBetween(p, new THREE.Vector3(p.x, 0, p.z), 0.04, 8));
      }
      const material = new THREE.MeshStandardMaterial({ color: i === 0 ? GOLD : CORAL, metalness: 0.45, roughness: 0.32 });
      this.add(mergeGeometries(parts), material);
    });
  }

  private buildSurroundings(assets: Assets): void {
    const sand = new THREE.MeshStandardMaterial({ color: 0xb98a5e, roughness: 1 });
    const outside = new THREE.Mesh(new THREE.CircleGeometry(178, 48).rotateX(-Math.PI / 2), sand);
    outside.position.y = -0.06;
    this.scene.add(outside);

    const spots: [number, number, number, number][] = [];
    for (const side of [-1, 1])
      for (let i = 0; i < 6; i++) {
        const jitter = Math.sin(i * 12.9 + side * 4.1);
        spots.push([side * (22.5 + Math.abs(jitter) * 2.6), -27 + i * 11 + jitter * 2.4, 0.86 + 0.22 * Math.abs(jitter), i * 2.1 + side]);
      }
    for (const [x, z] of [[-11, 37], [6, 38.5], [15, 36.5], [-14, -37], [2, -38.5], [12, -37]])
      spots.push([x, z, 0.95 + 0.12 * Math.sin(x), x]);
    const palm = palmGeometry();
    const trunk = new THREE.InstancedMesh(palm.trunk, new THREE.MeshStandardMaterial({ color: 0x8d6d4e, roughness: 0.95 }), spots.length);
    const leaf = new THREE.MeshStandardMaterial({ color: 0x3f6b3c, roughness: 0.75, side: THREE.DoubleSide });
    const crown = new THREE.InstancedMesh(palm.crown, leaf, spots.length);
    const m = new THREE.Matrix4();
    spots.forEach(([x, z, s, r], i) => {
      m.compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, r, 0)), new THREE.Vector3(s, s, s));
      trunk.setMatrixAt(i, m);
      crown.setMatrixAt(i, m);
    });
    trunk.castShadow = crown.castShadow = true;
    this.scene.add(trunk, crown);

    const wires: THREE.BufferGeometry[] = [];
    const bulbs: THREE.Vector3[] = [];
    const poles: THREE.BufferGeometry[] = [];
    for (const side of [-1, 1]) {
      const x = side * (HALF_X + 0.2);
      for (let i = 0; i < 5; i++) {
        const z = -26 + i * 13;
        poles.push(cylinderBetween(new THREE.Vector3(x, WALL_HEIGHT, z), new THREE.Vector3(x, WALL_HEIGHT + 2.6, z), 0.05, 6));
        if (i === 4) continue;
        const points = Array.from({ length: 11 }, (_, k) => {
          const t = k / 10;
          return new THREE.Vector3(x, WALL_HEIGHT + 2.5 - Math.sin(Math.PI * t) * 1.1, z + 13 * t);
        });
        bulbs.push(...points.slice(0, 10));
        wires.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 20, 0.012, 4));
      }
    }
    const dark = new THREE.MeshStandardMaterial({ color: INK, roughness: 0.7 });
    this.scene.add(new THREE.Mesh(mergeGeometries([...wires, ...poles].map((g) => (g.index ? g.toNonIndexed() : g))), dark));
    const bulb = new THREE.InstancedMesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffe2a0 }), bulbs.length);
    bulbs.forEach((p, i) => bulb.setMatrixAt(i, m.makeTranslation(p.x, p.y - 0.08, p.z)));
    this.scene.add(bulb);

    // A giant deck over each quarter pipe marks the ends of the park.
    for (const side of [-1, 1]) {
      const sign = deckPanel(assets.deck, 2.1, 8);
      sign.position.set(0, WALL_HEIGHT + 3, side * (HALF_Z + 0.6));
      sign.rotation.set(0, side > 0 ? Math.PI : 0, Math.PI / 2, "YXZ");
      this.scene.add(sign);
    }
  }

  private buildBoombox(source: THREE.Mesh): THREE.Sprite {
    const mesh = fitToSize(source, BOOMBOX.width);
    mesh.castShadow = mesh.receiveShadow = true;
    this.boombox.add(mesh);
    this.boombox.position.set(BOOMBOX.x, BOOMBOX.y, BOOMBOX.z);
    this.boombox.rotation.y = BOOMBOX.yaw;
    const glow = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: glowTexture(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }),
    );
    glow.position.set(0, 0.5, 0.55);
    glow.scale.setScalar(2.2);
    this.boombox.add(glow);
    this.scene.add(this.boombox);
    return glow;
  }

  private buildDecks(source: THREE.Mesh): void {
    const template = fitToSize(source, 1.05);
    template.geometry.translate(0, -0.15, 0);
    const material = (source.material as THREE.MeshStandardMaterial).clone();
    material.color.set(0xffd98a);
    material.emissive.set(0xff9d1e);
    material.emissiveIntensity = 0.32;
    material.metalness = 0.35;
    material.roughness = 0.35;
    const halo = new THREE.SpriteMaterial({ map: glowTexture(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.75 });
    for (const d of DECKS) {
      const group = new THREE.Group();
      group.position.set(d.x, d.y, d.z);
      const board = new THREE.Mesh(template.geometry, material);
      board.castShadow = true;
      const tilt = new THREE.Group();
      tilt.rotation.z = 0.42;
      tilt.add(board);
      const spin = new THREE.Group();
      spin.add(tilt);
      const glow = new THREE.Sprite(halo);
      glow.scale.setScalar(2.1);
      group.add(spin, glow);
      this.scene.add(group);
      this.decks.push({ group, board: spin, shown: 1 });
    }
  }

  /** `beat` runs from 1 on the kick down to 0. */
  update(time: number, dt: number, focus: THREE.Vector3, collected: boolean[], beat: number): void {
    // Snap the shadow box to whole texels so edges do not shimmer as he rolls.
    const texel = 38 / 2048;
    this.sun.target.position.set(Math.round(focus.x / texel) * texel, 0, Math.round(focus.z / texel) * texel);
    this.sun.position.copy(this.sun.target.position).addScaledVector(SUN_DIRECTION, 45);

    this.decks.forEach((d, i) => {
      d.shown += ((collected[i] ? 0 : 1) - d.shown) * (1 - Math.exp(-9 * dt));
      d.group.visible = d.shown > 0.02;
      d.group.scale.setScalar(Math.max(0.001, d.shown));
      d.group.position.y = DECKS[i].y + Math.sin(time * 1.8 + i) * 0.1 + (1 - d.shown) * 0.9;
      d.board.rotation.y = time * 1.7 + i * 1.1 + (1 - d.shown) * 8;
    });

    this.boombox.scale.set(1 + beat * 0.035, 1 + beat * 0.06, 1 + beat * 0.035);
    this.speakerGlow.material.opacity = beat * 0.35;
  }
}

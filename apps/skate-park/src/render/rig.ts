import * as THREE from "three";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";

/** Rider and board together, in world units. */
export const SKATER_HEIGHT = 1.75;

const BONES = ["hips", "chest", "head", "thighF", "thighB", "shinF", "shinB", "footF", "footB"] as const;
export type BoneName = (typeof BONES)[number];

/** Joint heights as fractions of the full model height. */
const JOINT = { ankle: 0.14, knee: 0.31, hip: 0.5, waist: 0.6, neck: 0.85 };

const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export type SkaterParts = {
  /** Board geometry centered on its own middle, long axis along +z. */
  board: THREE.BufferGeometry;
  boardCenter: THREE.Vector3;
  rider: THREE.SkinnedMesh;
  bones: Record<BoneName, THREE.Bone>;
  rest: Record<BoneName, THREE.Vector3>;
};

/** Labels every triangle with the connected piece of mesh it belongs to. */
function islands(geometry: THREE.BufferGeometry): { triangle: number[]; top: number[] } {
  const bare = new THREE.BufferGeometry();
  bare.setAttribute("position", geometry.getAttribute("position").clone());
  bare.setIndex(geometry.index);
  const welded = mergeVertices(bare, 1e-5);
  const index = welded.index;
  if (!index) throw new Error("The skater mesh has no triangles");
  const position = welded.getAttribute("position");
  const parent = Array.from({ length: position.count }, (_, i) => i);
  const find = (i: number): number => {
    while (parent[i] !== i) {
      parent[i] = parent[parent[i]];
      i = parent[i];
    }
    return i;
  };
  for (let i = 0; i < index.count; i += 3) {
    const a = find(index.getX(i));
    parent[find(index.getX(i + 1))] = a;
    parent[find(index.getX(i + 2))] = a;
  }
  const top: number[] = new Array(position.count).fill(-Infinity);
  for (let i = 0; i < position.count; i++) {
    const root = find(i);
    top[root] = Math.max(top[root], position.getY(i));
  }
  const triangle: number[] = [];
  for (let i = 0; i < index.count; i += 3) triangle.push(find(index.getX(i)));
  return { triangle, top };
}

function pick(geometry: THREE.BufferGeometry, triangles: number[]): THREE.BufferGeometry {
  const index = geometry.index;
  if (!index) throw new Error("The skater mesh has no index");
  const out = geometry.clone();
  out.setIndex(triangles.flatMap((t) => [index.getX(t * 3), index.getX(t * 3 + 1), index.getX(t * 3 + 2)]));
  return out;
}

/** Vertices actually used by the index, which matters after `pick`. */
function usedPoints(geometry: THREE.BufferGeometry): THREE.Vector3[] {
  const position = geometry.getAttribute("position");
  const used = new Set<number>(Array.from(geometry.index?.array ?? []));
  return [...used].map((i) => new THREE.Vector3().fromBufferAttribute(position, i));
}

/**
 * Turns the static skater model into a board and a posable rider.
 * The model faces +z with his board along x. The game wants the board along +z with his left foot forward.
 */
export function buildRig(source: THREE.Mesh): SkaterParts {
  const geometry = source.geometry.clone();
  const box = new THREE.Box3().setFromObject(source);
  const height = box.max.y - box.min.y;

  const { triangle, top } = islands(geometry);
  // The deck and everything bolted under it stays below ankle height. Shoes reach above it.
  const cut = box.min.y + height * 0.112;
  const boardTriangles: number[] = [];
  const riderTriangles: number[] = [];
  triangle.forEach((root, t) => (top[root] < cut ? boardTriangles : riderTriangles).push(t));

  const boardPoints = usedPoints(pick(geometry, boardTriangles));
  const middle = new THREE.Box3().setFromPoints(boardPoints).getCenter(new THREE.Vector3());
  let xx = 0;
  let zz = 0;
  let xz = 0;
  for (const p of boardPoints) {
    const x = p.x - middle.x;
    const z = p.z - middle.z;
    xx += x * x;
    zz += z * z;
    xz += x * z;
  }
  const skew = 0.5 * Math.atan2(2 * xz, xx - zz);

  const k = SKATER_HEIGHT / height;
  geometry.applyMatrix4(
    new THREE.Matrix4()
      .makeScale(k, k, k)
      .multiply(new THREE.Matrix4().makeRotationY(skew - Math.PI / 2))
      .multiply(new THREE.Matrix4().makeTranslation(-middle.x, -box.min.y, -middle.z)),
  );

  const board = pick(geometry, boardTriangles);
  const boardCenter = new THREE.Box3().setFromPoints(usedPoints(board)).getCenter(new THREE.Vector3());
  board.translate(-boardCenter.x, -boardCenter.y, -boardCenter.z);

  const body = pick(geometry, riderTriangles);
  const points = usedPoints(body);
  const around = (y: number, side: number): THREE.Vector3 => {
    const near = points.filter((p) => Math.abs(p.y - y) < 0.06 && p.z * side > 0.03);
    const sum = near.reduce((s, p) => s.add(p), new THREE.Vector3());
    return sum.divideScalar(Math.max(1, near.length)).setY(y);
  };
  const h = (f: number) => f * SKATER_HEIGHT;
  const rest = {
    hips: new THREE.Vector3(0, h(JOINT.hip), 0),
    chest: new THREE.Vector3(0, h(JOINT.waist), 0),
    head: new THREE.Vector3(0, h(JOINT.neck), 0),
    thighF: around(h(JOINT.hip - 0.06), 1).setY(h(JOINT.hip)),
    thighB: around(h(JOINT.hip - 0.06), -1).setY(h(JOINT.hip)),
    shinF: around(h(JOINT.knee), 1),
    shinB: around(h(JOINT.knee), -1),
    footF: around(h(JOINT.ankle), 1),
    footB: around(h(JOINT.ankle), -1),
  } satisfies Record<BoneName, THREE.Vector3>;
  const spine = points.filter((p) => p.y > h(JOINT.neck));
  const headCenter = spine.reduce((s, p) => s.add(p), new THREE.Vector3()).divideScalar(Math.max(1, spine.length));
  rest.head.x = headCenter.x;
  rest.head.z = headCenter.z;

  const position = body.getAttribute("position");
  const indices = new Uint16Array(position.count * 4);
  const weights = new Float32Array(position.count * 4);
  const id = Object.fromEntries(BONES.map((n, i) => [n, i])) as Record<BoneName, number>;
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i) / SKATER_HEIGHT;
    const z = position.getZ(i);
    const w = new Map<number, number>();
    const put = (name: BoneName, v: number) => v > 0 && w.set(id[name], (w.get(id[name]) ?? 0) + v);
    const head = smooth(0.835, 0.885, y);
    // Elbows and forearms hang below the waist but move with the chest.
    const arm = smooth(0.24, 0.31, Math.abs(z)) * smooth(0.47, 0.54, y);
    const chest = Math.max(smooth(0.52, 0.66, y), arm);
    const legs = (1 - smooth(0.42, 0.55, y)) * (1 - arm);
    put("head", head);
    put("chest", (1 - head) * chest);
    const lower = (1 - head) * (1 - chest);
    put("hips", lower * (1 - legs));
    const front = smooth(-0.035, 0.035, z);
    const shin = 1 - smooth(0.265, 0.355, y);
    const foot = 1 - smooth(0.115, 0.155, y);
    for (const [side, share] of [["F", front], ["B", 1 - front]] as const) {
      const leg = lower * legs * share;
      put(`thigh${side}`, leg * (1 - shin));
      put(`shin${side}`, leg * shin * (1 - foot));
      put(`foot${side}`, leg * shin * foot);
    }
    const kept = [...w.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4);
    const total = kept.reduce((s, [, v]) => s + v, 0);
    kept.forEach(([bone, v], n) => {
      indices[i * 4 + n] = bone;
      weights[i * 4 + n] = v / total;
    });
  }
  body.setAttribute("skinIndex", new THREE.BufferAttribute(indices, 4));
  body.setAttribute("skinWeight", new THREE.BufferAttribute(weights, 4));

  const bones = Object.fromEntries(
    BONES.map((name) => {
      const bone = new THREE.Bone();
      bone.name = name;
      bone.position.copy(rest[name]);
      return [name, bone];
    }),
  ) as Record<BoneName, THREE.Bone>;
  const rider = new THREE.SkinnedMesh(body, source.material);
  rider.add(...BONES.map((n) => bones[n]));
  rider.updateMatrixWorld(true);
  rider.bind(new THREE.Skeleton(BONES.map((n) => bones[n])));
  rider.frustumCulled = false;
  return { board, boardCenter, rider, bones, rest };
}

const reach = new THREE.Vector3();
const bend = new THREE.Vector3();

/** Knee position for a two-bone leg from `hip` to `foot`, bending towards `pole`. */
export function solveKnee(hip: THREE.Vector3, foot: THREE.Vector3, upper: number, lower: number, pole: THREE.Vector3): THREE.Vector3 {
  reach.copy(foot).sub(hip);
  const d = Math.min(Math.max(reach.length(), 1e-4), (upper + lower) * 0.9995);
  reach.normalize();
  const along = (upper * upper - lower * lower + d * d) / (2 * d);
  const out = Math.sqrt(Math.max(0, upper * upper - along * along));
  bend.copy(pole).addScaledVector(reach, -pole.dot(reach)).normalize();
  return hip.clone().addScaledVector(reach, along).addScaledVector(bend, out);
}

import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const base = `${import.meta.env.BASE_URL}assets/`;

const MODELS = { skater: "skater.glb", skateboard: "skateboard.glb", boombox: "ramp_prop.glb" } as const;
const TEXTURES = {
  concrete: "concrete_ground.webp",
  graffiti: "graffiti_wall.webp",
  sky: "sunset_sky.webp",
  deck: "deck_graphic.webp",
} as const;

export const DECK_ART_URL = `${base}${TEXTURES.deck}`;

export type Assets = Record<keyof typeof MODELS, THREE.Mesh> & Record<keyof typeof TEXTURES, THREE.Texture>;

/** Loads everything the park needs. `onProgress` gets 0 to 1. */
export async function loadAssets(onProgress: (fraction: number) => void): Promise<Assets> {
  const names = [...Object.values(MODELS), ...Object.values(TEXTURES)];
  const progress = new Map<string, number>(names.map((n) => [n, 0]));
  // Rough weights, so the bar follows megabytes and not file count.
  const weight = (n: string) => (n.endsWith(".glb") ? 10 : 1);
  const whole = names.reduce((sum, n) => sum + weight(n), 0);
  const report = (name: string, fraction: number) => {
    progress.set(name, Math.min(1, fraction));
    let done = 0;
    for (const [n, f] of progress) done += f * weight(n);
    onProgress(done / whole);
  };

  const gltf = new GLTFLoader();
  const textures = new THREE.TextureLoader();
  const model = async (file: string) => {
    const loaded = await gltf
      .loadAsync(base + file, (e) => e.total > 0 && report(file, e.loaded / e.total))
      .catch(() => Promise.reject(new Error(`${file} did not load`)));
    report(file, 1);
    let mesh: THREE.Mesh | undefined;
    loaded.scene.updateMatrixWorld(true);
    loaded.scene.traverse((o) => {
      if (o instanceof THREE.Mesh) mesh ??= o;
    });
    if (!mesh) throw new Error(`${file} has no mesh`);
    mesh.geometry.applyMatrix4(mesh.matrixWorld);
    return new THREE.Mesh(mesh.geometry, mesh.material);
  };
  const texture = async (file: string) => {
    const t = await textures.loadAsync(base + file).catch(() => Promise.reject(new Error(`${file} did not load`)));
    t.colorSpace = THREE.SRGBColorSpace;
    report(file, 1);
    return t;
  };

  const [skater, skateboard, boombox, concrete, graffiti, sky, deck] = await Promise.all([
    model(MODELS.skater),
    model(MODELS.skateboard),
    model(MODELS.boombox),
    texture(TEXTURES.concrete),
    texture(TEXTURES.graffiti),
    texture(TEXTURES.sky),
    texture(TEXTURES.deck),
  ]);
  return { skater, skateboard, boombox, concrete, graffiti, sky, deck };
}

/** Scales a mesh so its longest side is `size`, centers it, and stands it on y = 0. */
export function fitToSize(source: THREE.Mesh, size: number): THREE.Mesh {
  const box = new THREE.Box3().setFromObject(source);
  const dims = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const geometry = source.geometry.clone();
  const k = size / Math.max(dims.x, dims.y, dims.z);
  geometry.translate(-center.x, -box.min.y, -center.z);
  geometry.scale(k, k, k);
  return new THREE.Mesh(geometry, source.material);
}

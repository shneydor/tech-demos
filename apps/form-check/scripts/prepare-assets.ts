import { cpSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";

const root = join(import.meta.dir, "..");
const wasmSrc = join(root, "node_modules/@mediapipe/tasks-vision/wasm");
const wasmDest = join(root, "public/wasm");

if (!existsSync(wasmSrc)) {
  throw new Error("Missing @mediapipe/tasks-vision WASM. Run bun install in apps/form-check first.");
}

mkdirSync(wasmDest, { recursive: true });
cpSync(wasmSrc, wasmDest, { recursive: true });

const modelDest = join(root, "public/models/pose_landmarker_heavy.task");
const modelUrl =
  "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_heavy/float16/1/pose_landmarker_heavy.task";

if (!existsSync(modelDest)) {
  mkdirSync(dirname(modelDest), { recursive: true });
  console.log("Downloading Pose Landmarker Heavy…");
  const response = await fetch(modelUrl);
  if (!response.ok) {
    throw new Error(`Pose Landmarker download failed (${response.status})`);
  }
  const bytes = new Uint8Array(await response.arrayBuffer());
  await Bun.write(modelDest, bytes);
  console.log(`Saved pose_landmarker_heavy.task (${bytes.byteLength} bytes)`);
}

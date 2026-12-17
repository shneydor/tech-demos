import { FilesetResolver, PoseLandmarker, type PoseLandmarkerOptions } from "@mediapipe/tasks-vision";

export type Delegate = "GPU" | "CPU";

function assetUrl(path: string): string {
  return new URL(`${import.meta.env.BASE_URL}${path}`, window.location.href).href;
}

export async function fetchHeavyModel(onProgress: (ratio: number, label: string) => void): Promise<Uint8Array> {
  onProgress(0.04, "Loading the vision runtime");
  const response = await fetch(assetUrl("models/pose_landmarker_heavy.task"));
  if (!response.ok) {
    throw new Error(`Pose Landmarker Heavy did not load (${response.status}).`);
  }
  const total = Number(response.headers.get("content-length") ?? 0);
  const reader = response.body?.getReader();
  if (!reader) {
    const bytes = new Uint8Array(await response.arrayBuffer());
    onProgress(0.82, "Starting the landmarker");
    return bytes;
  }
  const chunks: Uint8Array[] = [];
  let received = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      chunks.push(value);
      received += value.byteLength;
      const ratio = total > 0 ? received / total : 0.5;
      onProgress(0.08 + ratio * 0.74, "Downloading Pose Landmarker Heavy");
    }
  }
  const bytes = new Uint8Array(received);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  onProgress(0.86, "Starting the landmarker");
  return bytes;
}

export async function createPoseLandmarker(model: Uint8Array, delegate: Delegate): Promise<PoseLandmarker> {
  const vision = await FilesetResolver.forVisionTasks(assetUrl("wasm/"));
  const options: PoseLandmarkerOptions = {
    baseOptions: {
      modelAssetBuffer: model,
      delegate,
    },
    runningMode: "VIDEO",
    numPoses: 1,
    minPoseDetectionConfidence: 0.5,
    minPosePresenceConfidence: 0.5,
    minTrackingConfidence: 0.5,
  };
  if (delegate === "GPU") {
    options.canvas = document.createElement("canvas");
  }
  return PoseLandmarker.createFromOptions(vision, options);
}

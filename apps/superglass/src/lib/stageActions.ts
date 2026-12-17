import { applyOps } from "@sg/api/ops";
import { endPresenting, startPresenting } from "@sg/commands/present";
import { slidesNow } from "@sg/commands/slides";
import { pickScenario, useRun } from "@sg/factory";
import { loadSample } from "@sg/samples";
import { bridge } from "@sg/scene/bridge";
import { useDoc } from "@sg/store/docStore";
import { useUI } from "@sg/store/uiStore";
import { factoryViewParts } from "@sg/ui/factory/slots";
import type { ApplyResult, DemoDoc, Slides } from "./types";
import type { ReplayStep } from "./replay";

const SAMPLE = "ai-software-factory";
export const RELEASE_SCENARIO = "s_release";

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

export function fitWhenReady(): void {
  let left = 24;
  const tryFit = (): void => {
    const camera = bridge.camera;
    if (camera) {
      camera.fit("all");
      return;
    }
    left -= 1;
    if (left > 0) window.setTimeout(tryFit, 100);
  };
  window.setTimeout(tryFit, 50);
}

function frame(mode: "2d" | "3d"): void {
  const camera = bridge.camera;
  if (!camera) return;
  if (mode === "3d") camera.setView("iso");
  window.setTimeout(() => bridge.camera?.fit("all"), 70);
}

export function stopMotion(): void {
  if (useUI.getState().presenting) endPresenting();
  useRun.getState().pause();
}

export function showFlat(): void {
  stopMotion();
  useUI.getState().setFactoryView("build");
  useUI.getState().setViewMode("2d");
  window.setTimeout(() => frame("2d"), 40);
}

export function showStacked(): void {
  stopMotion();
  useUI.getState().setFactoryView("build");
  useUI.getState().setViewMode("3d");
  window.setTimeout(() => frame("3d"), 40);
}

async function whenViewReady(view: "story" | "simulate"): Promise<void> {
  useUI.getState().setFactoryView(view);
  for (let i = 0; i < 40; i += 1) {
    if (Object.keys(factoryViewParts(view)).length > 0) {
      await wait(50);
      return;
    }
    await wait(50);
  }
}

export async function presentStory(): Promise<void> {
  useRun.getState().pause();
  if (useUI.getState().presenting) endPresenting();
  useUI.getState().setViewMode("2d");
  await whenViewReady("story");
  pickScenario(RELEASE_SCENARIO, { remember: false });
  useRun.getState().setPart("lead");
  if (!useUI.getState().presenting) startPresenting();
  window.setTimeout(() => bridge.camera?.fit("all"), 120);
}

export function presentationSlides(): Slides {
  return slidesNow();
}

export function stepPresentation(direction: "next" | "back"): void {
  const slides = slidesNow();
  if (direction === "next") slides.next();
  else slides.back();
}

export async function simulateLoad(): Promise<void> {
  if (useUI.getState().presenting) endPresenting();
  useUI.getState().setViewMode("3d");
  await whenViewReady("simulate");
  pickScenario(RELEASE_SCENARIO, { remember: false });
  useRun.getState().setPart("load");
  window.setTimeout(() => {
    bridge.camera?.setView("iso");
    bridge.camera?.fit("all");
    useRun.getState().play();
  }, 90);
}

export function pauseRun(): void {
  useRun.getState().pause();
}

export function loadFactory(): DemoDoc {
  const doc = loadSample(SAMPLE);
  if (!doc) throw new Error("The AI software factory sample is missing from this build.");
  useDoc.getState().setDocument(doc);
  return doc;
}

export function applyReplayStep(step: ReplayStep): ApplyResult {
  const result = applyOps(useDoc.getState().doc, step.ops);
  useDoc.getState().setDocument(result.doc);
  window.setTimeout(() => {
    if (useUI.getState().viewMode !== "3d") useUI.getState().setViewMode("3d");
    bridge.camera?.setView("iso");
    bridge.camera?.fit("all");
  }, 60);
  return result;
}

export function errorText(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  return "The patch was refused.";
}

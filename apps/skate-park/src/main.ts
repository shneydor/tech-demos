import "@fontsource/bowlby-one/latin-400.css";
import "@fontsource/barlow-condensed/latin-500.css";
import "@fontsource/barlow-condensed/latin-700.css";
import "./styles.css";
import * as THREE from "three";
import { Sound } from "./audio";
import { DECKS, sampleGround } from "./game/park";
import { Skater, STEP, type SimEvent } from "./game/physics";
import { Session, type GameMode } from "./game/session";
import { $, Hud, type Screen } from "./hud";
import { Input, type Press } from "./input";
import { DECK_ART_URL, fitToSize, loadAssets } from "./render/assets";
import { CameraRig, TITLE_SPOT } from "./render/camera";
import { Effects } from "./render/effects";
import { SkaterView } from "./render/skater";
import { World } from "./render/world";

const MAX_FRAME = 0.1;

const canvas = $<HTMLCanvasElement>("stage");
const hud = new Hud();
const sound = new Sound();
const sim = new Skater();
const session = new Session(storage());
const rig = new CameraRig();
const effects = new Effects();
const input = new Input(onPress, () => document.body.classList.add("touch"));

let screen: Screen = "loading";
let renderer: THREE.WebGLRenderer;
let world: World;
let view: SkaterView;
let showcase: (time: number) => void = () => {};

let last = 0;
let clock = 0;
let bank = 0;
let ratio = 1;
let slowFrames = 0;
let lastSecond = 0;
const before = new THREE.Vector3();
const drawn = new THREE.Vector3();

function storage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function show(next: Screen): void {
  screen = next;
  hud.setScreen(next);
  input.capturing = next === "playing";
  input.release();
}

function selectedMode(): GameMode {
  return document.querySelector<HTMLInputElement>("input[name=mode]:checked")?.value === "free" ? "free" : "run";
}

function start(mode = selectedMode()): void {
  sound.unlock();
  sound.suspend(false);
  session.start(mode);
  sim.reset();
  sim.resetDecks();
  sim.events = [];
  hud.reset();
  hud.toggleHelp(false);
  before.copy(sim.pos as THREE.Vector3);
  rig.snap(sim, before);
  lastSecond = 0;
  (document.activeElement as HTMLElement | null)?.blur();
  show("playing");
}

function pause(): void {
  if (screen !== "playing") return;
  show("paused");
  sound.suspend(true);
  $("resume").focus();
}

function resume(): void {
  if (screen !== "paused") return;
  sound.suspend(false);
  (document.activeElement as HTMLElement | null)?.blur();
  show("playing");
}

/** He waits on top of the funbox, side-on to the title camera. */
function poseForTitle(): void {
  sim.reset();
  sim.resetDecks();
  sim.pos = { x: TITLE_SPOT.x, y: TITLE_SPOT.y, z: TITLE_SPOT.z };
  sim.ground = sampleGround(TITLE_SPOT.x, TITLE_SPOT.z);
  sim.heading = TITLE_SPOT.heading;
  before.copy(sim.pos as THREE.Vector3);
}

function toTitle(): void {
  session.phase = "title";
  sound.suspend(false);
  poseForTitle();
  show("title");
  $("start").focus();
}

function onPress(press: Press): void {
  if (press.kind === "sound") {
    sound.unlock();
    sound.toggleSound();
    hud.setSound(sound);
  } else if (press.kind === "beat") {
    sound.unlock();
    sound.toggleBeat();
    hud.setSound(sound);
  } else if (press.kind === "help" && screen !== "loading") hud.toggleHelp();
  else if (press.kind === "pause") {
    if (screen === "playing") pause();
    else if (screen === "paused") resume();
  } else if (press.kind === "confirm") {
    // Enter on a focused control already activates it.
    const free = !document.activeElement || document.activeElement === document.body || document.activeElement instanceof HTMLInputElement;
    if (screen === "title" && free) start();
  } else if (screen === "playing") {
    if (press.kind === "trick") sim.trick(press.id);
    else if (press.kind === "reset") {
      session.abandon();
      sim.reset();
      before.copy(sim.pos as THREE.Vector3);
      rig.snap(sim, before);
    }
  }
}

function onEvent(e: SimEvent): void {
  session.handle(e);
  const at = new THREE.Vector3(sim.pos.x, sim.pos.y, sim.pos.z);
  switch (e.type) {
    case "push":
      sound.push();
      break;
    case "pop":
      sound.pop(e.power);
      view.pop();
      effects.puff(at, 5, 0.7);
      break;
    case "flip":
      sound.flip();
      break;
    case "trick":
      if (e.id !== "ollie") sound.chime(session.combo.multiplier);
      break;
    case "land":
      if (e.airTime < 0.15) break;
      sound.land(e.impact);
      view.land(e.impact);
      effects.puff(at, Math.min(16, 4 + e.impact * 1.4), 1.6);
      if (e.impact > 6) rig.kick(e.impact * 0.012);
      break;
    case "grindStart":
      sound.lock();
      effects.burst(at, 0xffc46b, 18, 3.5);
      break;
    case "collect": {
      const d = DECKS[e.index];
      sound.collect();
      effects.burst(new THREE.Vector3(d.x, d.y, d.z), 0xffc23d, 42, 4.5);
      break;
    }
    case "bail":
      sound.bail();
      rig.kick(0.3);
      effects.puff(at, 14, 2);
      break;
    case "bonk":
      sound.land(e.impact);
      rig.kick(Math.min(0.12, e.impact * 0.015));
      break;
  }
}

function simulate(dt: number): void {
  bank += dt;
  while (bank >= STEP) {
    bank -= STEP;
    before.set(sim.pos.x, sim.pos.y, sim.pos.z);
    sim.step(input.read(sim.speed));
    for (const e of sim.events.splice(0)) onEvent(e);
    const banks = session.stats.banks;
    session.tick(STEP, sim.mode === "ground" && !sim.manual);
    if (session.stats.banks > banks) sound.bank();
    if (session.phase === "over") {
      hud.showResults(session);
      show("over");
      $("again").focus();
      return;
    }
  }
  const second = Math.ceil(session.timeLeft);
  if (session.mode === "run" && second !== lastSecond && second <= 10 && second > 0) sound.tick();
  lastSecond = second;
}

/** Lowers the render resolution when a device cannot keep up, and never raises it again. */
function adaptQuality(dt: number): void {
  slowFrames = dt > 1 / 27 ? slowFrames + 1 : Math.max(0, slowFrames - 2);
  if (slowFrames < 40 || ratio <= 0.6) return;
  slowFrames = 0;
  ratio = Math.max(0.6, ratio * 0.8);
  resize();
}

function resize(): void {
  const width = window.innerWidth;
  const height = window.innerHeight;
  renderer.setPixelRatio(ratio);
  renderer.setSize(width, height, false);
  rig.resize(width, height);
}

function frame(now: number): void {
  requestAnimationFrame(frame);
  const raw = last ? (now - last) / 1000 : 1 / 60;
  last = now;
  const dt = Math.min(MAX_FRAME, raw);
  if (raw < 1) adaptQuality(raw);
  if (screen !== "paused") clock += dt;

  if (screen === "playing") simulate(dt);
  const mix = screen === "playing" ? bank / STEP : 1;
  drawn.set(
    before.x + (sim.pos.x - before.x) * mix + sim.posOffset.x,
    before.y + (sim.pos.y - before.y) * mix + sim.posOffset.y,
    before.z + (sim.pos.z - before.z) * mix + sim.posOffset.z,
  );

  if (screen !== "paused") {
    const grinding = sim.mode === "grind" && screen === "playing";
    if (grinding) effects.grind(drawn, new THREE.Vector3(sim.vel.x, sim.vel.y, sim.vel.z), dt);
    if (sim.sliding && Math.random() < dt * 40) effects.puff(drawn, 1, 0.8);
    view.update(sim, drawn, clock, dt);
    effects.update(dt, renderer.domElement.height, rig.camera.fov, grinding);
    if (screen === "title" || screen === "loading") rig.orbit(clock);
    else rig.chase(sim, drawn, dt);
    world.update(clock, dt, drawn, sim.collected, sound.pulse(clock));
    sound.update({
      speed: sim.speed,
      rolling: screen === "playing" && sim.mode === "ground",
      sliding: sim.sliding,
      grinding,
    });
  }
  if (screen === "playing") hud.update(session, sim, dt);
  if (screen === "title") showcase(clock);
  renderer.render(world.scene, rig.camera);
}

/** The board on the title card gets its own small transparent canvas. */
function buildShowcase(source: THREE.Mesh): (time: number) => void {
  const target = $<HTMLCanvasElement>("deck-spin");
  const small = new THREE.WebGLRenderer({ canvas: target, alpha: true, antialias: true });
  small.setSize(target.width, target.height, false);
  const scene = new THREE.Scene();
  const board = fitToSize(source, 1);
  board.geometry.translate(0, -0.14, 0);
  const tilt = new THREE.Group();
  tilt.rotation.z = 0.35;
  tilt.add(board);
  scene.add(tilt, new THREE.HemisphereLight(0xfff1dd, 0x6b7f8a, 2.6));
  const key = new THREE.DirectionalLight(0xffd9a8, 3);
  key.position.set(1, 1.5, 2);
  scene.add(key);
  const camera = new THREE.PerspectiveCamera(28, target.width / target.height, 0.1, 10);
  camera.position.set(0, 0.25, 2.25);
  camera.lookAt(0, 0, 0);
  return (time) => {
    board.rotation.y = time * 0.9;
    small.render(scene, camera);
  };
}

function wireUp(): void {
  input.bindButtons($("touch"));
  if (window.matchMedia("(pointer: coarse)").matches) {
    input.touch = true;
    document.body.classList.add("touch");
  }
  $("start").addEventListener("click", () => start());
  $("again").addEventListener("click", () => start(session.mode));
  $("restart").addEventListener("click", () => start(session.mode));
  $("resume").addEventListener("click", resume);
  $("quit").addEventListener("click", toTitle);
  $("menu").addEventListener("click", toTitle);
  const tool = (id: string, press: Press) =>
    $(id).addEventListener("click", (e) => {
      onPress(press);
      // Keep Space for the ollie instead of pressing this button again.
      if (screen === "playing") (e.currentTarget as HTMLElement).blur();
    });
  tool("help-button", { kind: "help" });
  tool("sound-button", { kind: "sound" });
  tool("beat-button", { kind: "beat" });
  tool("pause-button", { kind: "pause" });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pause();
  });
  window.addEventListener("resize", resize);
  hud.setSound(sound);
}

async function boot(): Promise<void> {
  $<HTMLImageElement>("deck-art").src = DECK_ART_URL;
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  ratio = Math.min(2, window.devicePixelRatio || 1);
  resize();

  const bar = $("load-bar");
  const assets = await loadAssets((f) => (bar.style.transform = `scaleX(${f.toFixed(3)})`));
  world = new World(assets, renderer);
  view = new SkaterView(assets.skater);
  world.scene.add(view.root, effects.group);
  poseForTitle();
  rig.orbit(0);
  renderer.compile(world.scene, rig.camera);
  showcase = buildShowcase(assets.skateboard);

  $("start-label").textContent = "Drop in";
  $<HTMLButtonElement>("start").disabled = false;
  show("title");
  requestAnimationFrame(frame);
}

wireUp();
boot().catch((error: unknown) => {
  console.error(error);
  const reason = error instanceof Error ? error.message : "Unknown error";
  const note = $("load-error");
  note.textContent = /webgl/i.test(reason) ? "This browser could not start WebGL, which the park needs." : `${reason}. Check your connection.`;
  note.hidden = false;
  const button = $<HTMLButtonElement>("start");
  $("start-label").textContent = "Try again";
  button.disabled = false;
  button.addEventListener("click", (e) => {
    e.stopImmediatePropagation();
    window.location.reload();
  }, { capture: true });
});

if (new URLSearchParams(window.location.search).has("debug")) Object.assign(window, { skatePark: { sim, session, sound, rig } });

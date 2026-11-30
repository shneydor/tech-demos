// Rebuild the committed players from a local anidoodle checkout.
// Not part of `bun run build`. GitHub Pages only packages the files already here.
//
//   ANIDOODLE_ENGINE=/path/to/anidoodle/skills/anidoodle/engine bun run generate
//
// Uses the engine's own build-page.mjs, then opens each player in Chrome and
// seeks the last frame for the poster. A page error fails the run.

import { execSync, spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const app = resolve(here, "..");
const engine = resolve(process.env.ANIDOODLE_ENGINE ?? "");
if (!process.env.ANIDOODLE_ENGINE) {
  console.error("generate: set ANIDOODLE_ENGINE to skills/anidoodle/engine");
  process.exit(1);
}

const require = createRequire(join(engine, "package.json"));
const { chromium } = require("playwright-core");
const chrome = process.env.CHROME ?? "/usr/bin/google-chrome";
let commit = "";
try {
  commit = execSync("git rev-parse HEAD", { cwd: engine, encoding: "utf8" }).trim();
} catch {
  commit = "";
}
const playersDir = join(app, "public/players");
const postersDir = join(app, "public/posters");
rmSync(playersDir, { recursive: true, force: true });
rmSync(postersDir, { recursive: true, force: true });
mkdirSync(playersDir, { recursive: true });
mkdirSync(postersDir, { recursive: true });

const kebab = (name) => name.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
const registry = JSON.parse(readFileSync(join(engine, "styles.gen.json"), "utf8"));
const pkg = JSON.parse(readFileSync(join(engine, "package.json"), "utf8"));

const run = (cmd, args, cwd) =>
  new Promise((ok, fail) => {
    const child = spawn(cmd, args, { cwd, stdio: "inherit" });
    child.on("exit", (code) => (code === 0 ? ok() : fail(new Error(`${cmd} ${args.join(" ")} exited ${code}`))));
  });

const films = [
  ...registry.map((style) => ({ kind: "style", style, film: style.drawFilm })),
  { kind: "film", film: "mechanicalLepidoptera" },
];

for (const item of films) {
  const out = join(engine, "dist", `${item.film}.html`);
  await run("node", ["tools/build-page.mjs", item.film], engine);
  const html = readFileSync(out, "utf8");
  const note = `<!-- Emitted by anidoodle ${pkg.version} tools/build-page.mjs. Film: ${item.film}. Apache-2.0. Copyright 2026 Alex Greenshpun. https://github.com/alexgreensh/anidoodle -->\n`;
  const file = `${kebab(item.film)}.html`;
  writeFileSync(join(playersDir, file), note + html);
  item.file = `players/${file}`;
  item.bytes = Buffer.byteLength(note + html);
  item.sha256 = createHash("sha256").update(note + html).digest("hex");
}

const browser = await chromium.launch({
  executablePath: chrome,
  args: ["--headless=new", "--disable-gpu", "--no-sandbox"],
});
const page = await browser.newPage({ viewport: { width: 720, height: 720 }, deviceScaleFactor: 1 });
const failures = [];
page.on("pageerror", (error) => failures.push(String(error)));

async function probe(item) {
  failures.length = 0;
  const src = pathToFileURL(join(playersDir, item.file.slice("players/".length))).href;
  await page.goto(src, { waitUntil: "load" });
  const meta = await page.evaluate(async () => {
    await window.FILM.ready;
    window.FILM.mount(0.5);
    const last = window.FILM.meta.durationFrames - 1;
    window.FILM.seek(0);
    window.FILM.seek(last);
    return window.FILM.meta;
  });
  if (failures.length) throw new Error(`${item.film}: ${failures.join("; ")}`);
  const png = join(postersDir, `.${kebab(item.film)}.png`);
  const jpg = join(postersDir, `${kebab(item.film)}.jpg`);
  await page.locator("#film").screenshot({ path: png });
  await run("ffmpeg", ["-y", "-loglevel", "error", "-i", png, "-vf", "scale=320:320", "-q:v", "4", jpg], app);
  rmSync(png, { force: true });
  return {
    title: meta.title,
    width: meta.W,
    height: meta.H,
    fps: meta.fps,
    durationFrames: meta.durationFrames,
    hasAudio: meta.hasAudio,
    shots: meta.shots,
    poster: `posters/${kebab(item.film)}.jpg`,
  };
}

const styles = [];
for (const item of films) {
  const meta = await probe(item);
  console.log(`${item.film}  ${meta.durationFrames} frames  ${item.bytes} bytes`);
  if (item.kind === "style") {
    styles.push({
      id: item.style.id,
      name: item.style.name,
      family: item.style.family,
      medium: item.style.medium,
      hero: item.style.hero,
      drawFilm: item.style.drawFilm,
      player: item.file,
      poster: meta.poster,
      bytes: item.bytes,
      sha256: item.sha256,
      title: meta.title,
      width: meta.width,
      height: meta.height,
      fps: meta.fps,
      durationFrames: meta.durationFrames,
      hasAudio: meta.hasAudio,
    });
  } else {
    item.meta = meta;
  }
}
await browser.close();

const filmItem = films.find((item) => item.kind === "film");
const catalog = {
  engineVersion: pkg.version,
  commit,
  tool: "node tools/build-page.mjs",
  sourceUrl: "https://github.com/alexgreensh/anidoodle",
  license: "Apache-2.0",
  copyright: "Copyright 2026 Alex Greenshpun",
  defaultStyleId: "balloon",
  note: "These players were emitted by anidoodle before this page was published. The page only plays them.",
  styles,
  film: {
    id: "mechanicalLepidoptera",
    name: "Mechanical Lepidoptera",
    player: filmItem.file,
    poster: filmItem.meta.poster,
    bytes: filmItem.bytes,
    sha256: filmItem.sha256,
    title: filmItem.meta.title,
    width: filmItem.meta.width,
    height: filmItem.meta.height,
    fps: filmItem.meta.fps,
    durationFrames: filmItem.meta.durationFrames,
    hasAudio: filmItem.meta.hasAudio,
    shots: filmItem.meta.shots,
  },
};
writeFileSync(join(app, "public/catalog.json"), JSON.stringify(catalog, null, 2) + "\n");
console.log(`catalog: ${styles.length} styles + ${catalog.film.name}`);

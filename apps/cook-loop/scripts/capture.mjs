// Screenshots of the component, one fixed viewport per shot.
// Usage: node scripts/capture.mjs http://127.0.0.1:5173

import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { dirname, resolve } from "node:path";

const base = process.argv[2];
if (!base) {
  console.error("usage: node scripts/capture.mjs http://127.0.0.1:5173 [reference|1|2|3|4]");
  process.exit(1);
}

const root = resolve(import.meta.dirname, "..");
const shots = [
  ["reference", "cook/refs/R01.png", "public/stills/R01.png"],
  ["1", "cook/stills/r01/S01.png", "public/stills/r01.png"],
  ["2", "cook/stills/r02/S01.png", "public/stills/r02.png"],
  ["3", "cook/stills/r03/S01.png", "public/stills/r03.png"],
  ["4", "cook/stills/r04/S01.png", "public/stills/r04.png"],
];

const chrome = process.env.CHROME ?? "google-chrome";

function shot(id, dest) {
  const url = `${base.replace(/\/$/, "")}/?capture=${id}`;
  const absolute = resolve(root, dest);
  mkdirSync(dirname(absolute), { recursive: true });
  const result = spawnSync(
    chrome,
    [
      "--headless=new",
      "--disable-gpu",
      "--hide-scrollbars",
      "--no-sandbox",
      "--disable-dev-shm-usage",
      "--force-device-scale-factor=1",
      "--virtual-time-budget=8000",
      "--timeout=12000",
      `--screenshot=${absolute}`,
      `--window-size=360,480`,
      url,
    ],
    { stdio: "inherit", timeout: 20000 },
  );
  if (!existsSync(absolute)) {
    console.error(`chrome did not write ${dest} (status ${result.status})`);
    process.exit(result.status ?? 1);
  }
  console.log(`wrote ${dest}`);
}

const requested = process.argv.slice(3);
const chosen = requested.length ? shots.filter((shotRow) => requested.includes(shotRow[0])) : shots;

for (const [id, ledgerPath, publicPath] of chosen) {
  shot(id, ledgerPath);
  const from = resolve(root, ledgerPath);
  const to = resolve(root, publicPath);
  mkdirSync(dirname(to), { recursive: true });
  copyFileSync(from, to);
  console.log(`copied ${publicPath}`);
}

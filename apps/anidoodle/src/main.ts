import "./style.css";

type Shot = { id: string; start: number; end: number };

type StyleEntry = {
  id: string;
  name: string;
  family: string;
  medium: string;
  hero: string;
  drawFilm: string;
  player: string;
  poster: string;
  title: string;
  width: number;
  height: number;
  fps: number;
  durationFrames: number;
  hasAudio: boolean;
};

type FilmEntry = {
  id: string;
  name: string;
  player: string;
  poster: string;
  title: string;
  fps: number;
  durationFrames: number;
  hasAudio: boolean;
  shots: Shot[];
};

type Catalog = {
  engineVersion: string;
  commit: string;
  tool: string;
  sourceUrl: string;
  license: string;
  copyright: string;
  defaultStyleId: string;
  note: string;
  styles: StyleEntry[];
  film: FilmEntry;
};

type FilmApi = {
  ready: Promise<unknown>;
  meta: { title: string; W: number; H: number; fps: number; durationFrames: number };
  mount: (scale: number) => unknown;
  seek: (frame: number) => unknown;
  frame: () => number;
};

const app = document.querySelector<HTMLDivElement>("#app");
if (!app) throw new Error("missing #app");

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function secondsLabel(frames: number, fps: number): string {
  const seconds = frames / fps;
  const shown = Number.isInteger(seconds) ? String(seconds) : seconds.toFixed(1);
  return `${frames.toLocaleString("en-US")} frames, ${shown} seconds`;
}

function filmApi(frame: HTMLIFrameElement): FilmApi | null {
  try {
    const api = (frame.contentWindow as (Window & { FILM?: FilmApi }) | null)?.FILM;
    return api ?? null;
  } catch {
    return null;
  }
}

function mountScale(frame: HTMLIFrameElement, width: number): number {
  const box = frame.clientWidth || frame.parentElement?.clientWidth || width;
  return Math.max(0.25, Math.min(1, box / width));
}

async function loadCatalog(): Promise<Catalog> {
  const response = await fetch("./catalog.json");
  if (!response.ok) throw new Error(`catalog.json ${response.status}`);
  return (await response.json()) as Catalog;
}

function renderShell(catalog: Catalog): {
  stage: HTMLElement;
  styleFrame: HTMLIFrameElement;
  filmFrame: HTMLIFrameElement;
  gate: HTMLElement;
  draw: HTMLButtonElement;
  status: HTMLElement;
  counter: HTMLElement;
  medium: HTMLElement;
  styleButtons: Map<string, HTMLButtonElement>;
  filmButton: HTMLButtonElement;
} {
  const styles = [...catalog.styles].sort((a, b) => a.name.localeCompare(b.name));
  const filmLength = secondsLabel(catalog.film.durationFrames, catalog.film.fps);
  app!.innerHTML = `
    <main class="wrap">
      <p class="kicker">Pre-generated output</p>
      <h1>Anidoodle</h1>
      <p class="lead">This page plays pictures and a film that anidoodle already built. It does not make a new drawing.</p>
      <div class="stage" id="stage" data-mode="idle">
        <iframe class="style-player" title="Style drawing"></iframe>
        <iframe class="film-player" title="Mechanical Lepidoptera"></iframe>
        <div class="gate">
          <button class="draw" type="button">Draw a picture</button>
          <p>One press starts the crayon balloon, from the first frame.</p>
        </div>
      </div>
      <div class="readout">
        <p id="status" role="status"></p>
        <p id="counter" class="counter" aria-hidden="true"></p>
        <p id="medium" class="medium"></p>
      </div>
      <h2>${catalog.styles.length} styles</h2>
      <p class="section-note">Pick a style. The picture draws itself, frame by frame, from the player anidoodle emitted for that style.</p>
      <div class="styles" id="styles"></div>
      <h2>${escapeHtml(catalog.film.name)}</h2>
      <p class="section-note">The example film shipped with anidoodle: ${filmLength}${catalog.film.hasAudio ? ", with its score" : ""}. The button starts the self-contained HTML player anidoodle emitted. That player keeps time with the score. Click the picture to pause or resume.</p>
      <div class="film-row">
        <img src="./${catalog.film.poster}" width="112" height="112" alt="Last frame of ${catalog.film.name}">
        <button class="film-button" type="button">Play the film</button>
      </div>
      <footer>
        <p>${catalog.copyright}. ${catalog.license}.</p>
        <p>${catalog.note} Emitted by anidoodle ${catalog.engineVersion} with <code>${catalog.tool}</code>${catalog.commit ? `, commit ${catalog.commit.slice(0, 12)}` : ""}.</p>
        <p>
          <a href="${catalog.sourceUrl}">github.com/alexgreensh/anidoodle</a>
          · <a href="./APACHE-2.0-LICENSE.txt">Apache License 2.0</a>
          · <a href="./NOTICE.md">Notices</a>
        </p>
      </footer>
    </main>
  `;

  const list = app!.querySelector<HTMLDivElement>("#styles")!;
  const styleButtons = new Map<string, HTMLButtonElement>();
  for (const style of styles) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "style";
    button.dataset.id = style.id;
    button.setAttribute("aria-pressed", "false");
    button.innerHTML = `
      <img src="./${encodeURI(style.poster)}" width="320" height="320" alt="${escapeHtml(style.name)}: ${escapeHtml(style.hero)}">
      <span class="name">${escapeHtml(style.name)}</span>
      <span class="hero">${escapeHtml(style.hero)}</span>
    `;
    list.append(button);
    styleButtons.set(style.id, button);
  }

  return {
    stage: app!.querySelector<HTMLElement>("#stage")!,
    styleFrame: app!.querySelector<HTMLIFrameElement>(".style-player")!,
    filmFrame: app!.querySelector<HTMLIFrameElement>(".film-player")!,
    gate: app!.querySelector<HTMLElement>(".gate")!,
    draw: app!.querySelector<HTMLButtonElement>(".draw")!,
    status: app!.querySelector<HTMLElement>("#status")!,
    counter: app!.querySelector<HTMLElement>("#counter")!,
    medium: app!.querySelector<HTMLElement>("#medium")!,
    styleButtons,
    filmButton: app!.querySelector<HTMLButtonElement>(".film-button")!,
  };
}

function start(catalog: Catalog): void {
  const ui = renderShell(catalog);
  const byId = new Map(catalog.styles.map((style) => [style.id, style]));
  let selected = byId.get(catalog.defaultStyleId) ?? catalog.styles[0];
  let token = 0;
  let filmReady = false;
  let filmPlaying = false;

  const markSelected = (id: string) => {
    for (const [styleId, button] of ui.styleButtons) {
      button.setAttribute("aria-pressed", styleId === id ? "true" : "false");
    }
  };

  const showStyleStage = () => {
    ui.stage.dataset.mode = "style";
    ui.stage.classList.add("is-playing");
    ui.stage.scrollIntoView({ block: "nearest" });
  };

  const pauseFilm = () => {
    if (!filmPlaying) return;
    ui.filmFrame.contentDocument?.getElementById("film")?.click();
  };

  const fail = (message: string) => {
    ui.status.textContent = message;
    ui.counter.textContent = "";
  };

  const playStyle = (style: StyleEntry) => {
    token += 1;
    const run = token;
    selected = style;
    markSelected(style.id);
    pauseFilm();
    showStyleStage();
    ui.medium.textContent = `${style.family}. ${style.medium}`;
    ui.status.textContent = `Loading ${style.name}.`;
    ui.counter.textContent = "";

    ui.styleFrame.onload = async () => {
      if (run !== token) return;
      const api = filmApi(ui.styleFrame);
      if (!api) {
        fail(`${style.name} did not play. The player file has no FILM.`);
        return;
      }
      try {
        await api.ready;
        if (run !== token) return;
        api.mount(mountScale(ui.styleFrame, api.meta.W));
        const last = api.meta.durationFrames - 1;
        if (reducedMotion()) {
          api.seek(last);
          ui.status.textContent = `${style.name}. Reduced motion is on, so this stays on the finished frame.`;
          ui.counter.textContent = `Frame ${api.meta.durationFrames} of ${api.meta.durationFrames}. ${api.meta.title}.`;
          return;
        }
        ui.status.textContent = `${style.name} is drawing.`;
        let frame = 0;
        const step = () => {
          if (run !== token) return;
          api.seek(frame);
          ui.counter.textContent = `Frame ${frame + 1} of ${api.meta.durationFrames}. ${api.meta.title}.`;
          frame += 1;
          if (frame < api.meta.durationFrames) requestAnimationFrame(step);
          else ui.status.textContent = `${style.name} finished.`;
        };
        step();
      } catch {
        if (run !== token) return;
        fail(`${style.name} did not play.`);
      }
    };
    ui.styleFrame.src = `./${style.player}?adapter=gallery&run=${run}`;
  };

  ui.draw.addEventListener("click", () => playStyle(selected));
  for (const [id, button] of ui.styleButtons) {
    button.addEventListener("click", () => {
      const style = byId.get(id);
      if (style) playStyle(style);
    });
  }

  ui.filmFrame.addEventListener("load", () => {
    const api = filmApi(ui.filmFrame);
    const canvas = ui.filmFrame.contentDocument?.getElementById("film");
    canvas?.addEventListener("click", () => {
      filmPlaying = !filmPlaying;
      ui.filmButton.textContent = filmPlaying ? "Pause the film" : "Play the film";
      ui.status.textContent = filmPlaying
        ? "The film player is running. Click the picture to pause or resume."
        : "The film is paused.";
    });
    if (!api) return;
    void api.ready.then(() => {
      filmReady = true;
    }).catch(() => {
      filmReady = false;
    });
  });
  ui.filmFrame.src = `./${catalog.film.player}`;

  ui.filmButton.addEventListener("click", () => {
    if (!filmReady) {
      ui.status.textContent = "The film player is still loading. Press the button again in a moment.";
      return;
    }
    token += 1;
    ui.stage.dataset.mode = "film";
    ui.stage.classList.add("is-playing");
    ui.stage.scrollIntoView({ block: "nearest" });
    ui.medium.textContent = "";
    ui.counter.textContent = catalog.film.hasAudio
      ? `${catalog.film.name}. ${secondsLabel(catalog.film.durationFrames, catalog.film.fps)}, with its score.`
      : `${catalog.film.name}. ${secondsLabel(catalog.film.durationFrames, catalog.film.fps)}.`;
    ui.filmFrame.contentDocument?.getElementById("film")?.click();
    ui.filmFrame.contentWindow?.focus();
  });

  const gateNote = ui.gate.querySelector("p");
  if (gateNote) gateNote.textContent = `One press starts ${selected.name}: ${selected.hero}.`;
  markSelected(selected.id);
  ui.status.textContent = catalog.note;
  ui.medium.textContent = `${selected.name}. ${selected.hero}.`;
}

loadCatalog().then(start).catch(() => {
  app.innerHTML = `<main class="wrap"><h1>Anidoodle</h1><p class="lead">The catalog of pre-generated players did not load.</p></main>`;
});

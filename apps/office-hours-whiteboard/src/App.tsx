import { useEffect, useState } from "react";
import { Collaborator } from "./Collaborator";
import { useWorkshop } from "./useWorkshop";
import { Whiteboard } from "./Whiteboard";

type View = "split" | "collaborator" | "whiteboard";

function currentView(): View {
  const value = new URLSearchParams(window.location.search).get("view");
  if (value === "collaborator" || value === "whiteboard") return value;
  return "split";
}

function viewHref(view: View): string {
  const params = new URLSearchParams(window.location.search);
  if (view === "split") params.delete("view");
  else params.set("view", view);
  const query = params.toString();
  return query ? `?${query}` : "./";
}

function useNarrow(max = 980): boolean {
  const query = `(max-width: ${max}px)`;
  const [narrow, setNarrow] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const media = window.matchMedia(query);
    const onChange = () => setNarrow(media.matches);
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [query]);
  return narrow;
}

export default function App() {
  const workshop = useWorkshop();
  const view = currentView();
  const narrow = useNarrow();
  const [pane, setPane] = useState<"collaborator" | "whiteboard">("collaborator");
  const hideCollab = view === "split" && narrow && pane !== "collaborator";
  const hideBoard = view === "split" && narrow && pane !== "whiteboard";

  return (
    <div className={`shell view-${view}`} data-view={view}>
      <header className="topbar">
        <div className="brand">
          <p className="eyebrow">Office hours</p>
          <h1>{view === "split" ? "Live workshop" : view === "collaborator" ? "Collaborator tab" : "Whiteboard tab"}</h1>
        </div>
        <nav className="view-links" aria-label="Views">
          {view !== "split" ? (
            <a className="btn" href={viewHref("split")}>
              Split screen
            </a>
          ) : null}
          {view !== "collaborator" ? (
            <a className="btn" href={viewHref("collaborator")} target="_blank" rel="noreferrer">
              Open Collaborator tab
            </a>
          ) : null}
          {view !== "whiteboard" ? (
            <a className="btn" href={viewHref("whiteboard")} target="_blank" rel="noreferrer">
              Open Whiteboard tab
            </a>
          ) : null}
        </nav>
      </header>

      {view === "split" ? (
        <div className="narrow-switch" role="tablist" aria-label="Which pane">
          <button type="button" aria-pressed={pane === "collaborator"} onClick={() => setPane("collaborator")}>
            Collaborator
          </button>
          <button type="button" aria-pressed={pane === "whiteboard"} onClick={() => setPane("whiteboard")}>
            Whiteboard
          </button>
        </div>
      ) : null}

      <div className="panes">
        {view !== "whiteboard" ? (
          <section className="pane pane-collab" hidden={hideCollab} aria-label="Collaborator">
            <Collaborator workshop={workshop} />
          </section>
        ) : null}
        {view !== "collaborator" ? (
          <section className="pane pane-board" hidden={hideBoard} aria-label="Whiteboard">
            <Whiteboard workshop={workshop} />
          </section>
        ) : null}
      </div>
    </div>
  );
}

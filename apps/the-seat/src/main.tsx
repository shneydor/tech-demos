import "@fontsource-variable/schibsted-grotesk/index.css";
import "@fontsource/ibm-plex-mono/latin-400.css";
import "@fontsource/ibm-plex-mono/latin-600.css";
import "./styles.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { FarView } from "./components/FarView";
import { NearView } from "./components/NearView";

const far = new URLSearchParams(location.search).get("view") === "far";
document.documentElement.dataset.view = far ? "far" : "near";
document.title = far ? "The Seat, far view" : "The Seat";

createRoot(document.getElementById("root")!).render(<StrictMode>{far ? <FarView /> : <NearView />}</StrictMode>);

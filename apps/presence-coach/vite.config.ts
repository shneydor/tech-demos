import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// Relative base so the built demo works at /tech-demos/presence-coach/.
export default defineConfig({
  base: "./",
  plugins: [react()],
});

import { defineConfig } from "vite";

// Relative base so the built demo works at /tech-demos/skate-park/.
export default defineConfig({
  base: "./",
  build: { chunkSizeWarningLimit: 900 },
});

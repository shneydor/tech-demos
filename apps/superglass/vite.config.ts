import path from "node:path";
import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const root = path.dirname(fileURLToPath(import.meta.url));
const superglassRoot = path.resolve(root, "node_modules/superglass");
const superglassSrc = path.join(superglassRoot, "src");

// Relative base so the built demo works at /tech-demos/superglass/.
export default defineConfig({
  base: "./",
  plugins: [react()],
  define: {
    __APP_VERSION__: JSON.stringify("0.5.0"),
  },
  resolve: {
    alias: {
      "@sg": superglassSrc,
    },
    dedupe: ["react", "react-dom", "three"],
  },
  // Artwork and shape packs are import.meta.glob'd from the Superglass source.
  // Prebundling would skip those globs and the canvas would have no icons.
  optimizeDeps: {
    exclude: ["superglass"],
  },
  server: {
    host: "127.0.0.1",
    fs: {
      allow: [root, superglassRoot],
    },
  },
  build: {
    chunkSizeWarningLimit: 4000,
  },
});

import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// Relative base so the build works at /tech-demos/hook-lab-video/.
export default defineConfig({
  base: "./",
  plugins: [react()],
});

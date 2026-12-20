import { defineConfig } from 'vite'

// Relative base so the built demo works at /tech-demos/mg-styles-15/.
export default defineConfig({
  base: './',
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    emptyOutDir: true,
    target: 'es2022',
  },
})

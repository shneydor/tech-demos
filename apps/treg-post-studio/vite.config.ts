import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

// Build only: the dev server needs a websocket and inline scripts.
function limitRequests(): Plugin {
  const policy = [
    "default-src 'self'",
    'connect-src https://treg.to',
    "form-action 'none'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self' data:",
  ].join('; ')
  return {
    name: 'limit-requests',
    apply: 'build',
    transformIndexHtml: () => [
      {
        tag: 'meta',
        attrs: { 'http-equiv': 'Content-Security-Policy', content: policy },
        injectTo: 'head-prepend',
      },
    ],
  }
}

// Relative base so the built demo works at /tech-demos/treg-post-studio/.
export default defineConfig({
  base: './',
  build: { modulePreload: { polyfill: false } },
  plugins: [react(), limitRequests()],
})

// Static server for the source tree (`bun run dev`) or dist (`bun run preview`).
import { resolve, sep } from 'node:path'

const arg = process.argv[2]
const root = resolve(arg ? arg : resolve(import.meta.dir, '..'))
const port = Number(process.env.PORT) || 4173

Bun.serve({
  hostname: '0.0.0.0',
  port,
  async fetch(req) {
    const url = new URL(req.url)
    let pathname = decodeURIComponent(url.pathname)
    if (pathname.endsWith('/')) pathname += 'index.html'
    const file = resolve(root, `.${pathname}`)
    if (file !== root && !file.startsWith(root + sep)) {
      return new Response('Not found', { status: 404 })
    }
    const asset = Bun.file(file)
    if (!(await asset.exists())) return new Response('Not found', { status: 404 })
    return new Response(asset)
  },
})

console.log(`papercraft ${root} on http://127.0.0.1:${port}/`)

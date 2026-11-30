// Copy the static page into dist/. URLs in index.html are already relative.
import { cp, mkdir, rm } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const app = join(dirname(fileURLToPath(import.meta.url)), '..')
const dist = join(app, 'dist')

await rm(dist, { recursive: true, force: true })
await mkdir(dist, { recursive: true })

for (const rel of ['index.html', 'papercraft-LICENSE.txt', 'src', 'vendor']) {
  await cp(join(app, rel), join(dist, rel), { recursive: true })
}

console.log(`built ${dist}`)

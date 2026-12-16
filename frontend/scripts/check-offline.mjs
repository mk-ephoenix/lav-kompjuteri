// Fails the build if the bundled HTML or CSS loads anything from the network
// (Google Fonts, CDNs, remote scripts/images). The desktop app must work with
// no internet connection, so every asset has to come from npm or src/.
//
// JS bundles are not scanned: libraries embed harmless URL strings (e.g. React
// error links). Never call fetch()/import() with a remote URL in app code.
import { readdirSync, readFileSync } from 'node:fs'
import { join, extname } from 'node:path'
import { fileURLToPath } from 'node:url'

const dist = fileURLToPath(new URL('../dist/', import.meta.url))
const remote = [
  /<(?:script|link|img|iframe|source)\b[^>]*\b(?:src|href)\s*=\s*["']?(?:https?:)?\/\//gi,
  /url\(\s*["']?(?:https?:)?\/\//gi,
  /@import\s+(?:url\()?\s*["']?(?:https?:)?\/\//gi,
]

function* files(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) yield* files(path)
    else if (['.html', '.css'].includes(extname(path))) yield path
  }
}

const problems = []
for (const file of files(dist)) {
  const text = readFileSync(file, 'utf8')
  for (const re of remote) {
    for (const m of text.matchAll(re)) problems.push(`${file}: ${m[0]}`)
  }
}

if (problems.length > 0) {
  console.error('Offline check failed – remote resources found in the build:')
  for (const p of problems) console.error('  ' + p)
  console.error('Bundle the asset locally (npm package or src/assets) instead.')
  process.exit(1)
}
console.log('Offline check passed: no remote resources in dist/.')

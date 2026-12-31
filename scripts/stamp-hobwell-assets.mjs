// Adds a fingerprint of each file's contents to the site's CSS and script links (hobwell.css?v=3f9a1c2b), so
// browsers can keep those files for a year (next.config.mjs) and still fetch a new copy the moment one changes.
// Runs as part of `hobwell:assets`, so every deploy stamps the files it actually ships.
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..')
const publicDir = path.join(root, 'public')
const pages = [
  ...fs.readdirSync(path.join(publicDir, 'hobwell')).filter(f => f.endsWith('.html')).map(f => path.join(publicDir, 'hobwell', f)),
  path.join(root, 'lib/pages/join.ts'),
  path.join(root, 'lib/pages/journey.ts'),
  path.join(root, 'lib/pages/embed.ts'),
  path.join(root, 'lib/pages/quote-analyser.ts'),
  path.join(root, 'lib/pages/quote.ts'),
]
const ASSET = /(["'`(])(\/hobwell\/[A-Za-z0-9_./-]+\.(?:css|js))(?:\?v=[0-9a-f]+)?(?=["'`)\s])/g

const hashes = new Map()
const hashOf = url => {
  if (!hashes.has(url)) {
    const file = path.join(publicDir, url)
    hashes.set(url, fs.existsSync(file) ? crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex').slice(0, 8) : null)
  }
  return hashes.get(url)
}

let changed = 0
for (const page of pages) {
  const before = fs.readFileSync(page, 'utf8')
  const after = before.replace(ASSET, (match, quote, url) => {
    const hash = hashOf(url)
    return hash ? `${quote}${url}?v=${hash}` : match
  })
  if (after !== before) {
    fs.writeFileSync(page, after)
    changed++
  }
}
console.log(`Stamped asset links in ${changed} of ${pages.length} pages (${[...hashes.values()].filter(Boolean).length} files).`)

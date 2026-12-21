import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..')
const pagesDir = path.join(root, 'public/hobwell')
const vendorDir = path.join(pagesDir, 'vendor')
fs.mkdirSync(vendorDir, { recursive: true })

fs.copyFileSync(require.resolve('iconify-icon/dist/iconify-icon.min.js'), path.join(vendorDir, 'iconify-icon.min.js'))

// The quote checker reads PDFs (pdf.js) and photos (Tesseract) in the visitor's browser, served from this site
// because the CSP only allows its own scripts. The English model, ocr/eng.traineddata.gz, is from
// github.com/tesseract-ocr/tessdata_fast and committed, as it isn't on npm.
const pdfDir = path.join(vendorDir, 'pdf')
const ocrDir = path.join(vendorDir, 'ocr')
fs.mkdirSync(pdfDir, { recursive: true })
fs.mkdirSync(ocrDir, { recursive: true })
for (const file of ['pdf.min.mjs', 'pdf.worker.min.mjs']) fs.copyFileSync(require.resolve(`pdfjs-dist/legacy/build/${file}`), path.join(pdfDir, file))
for (const file of ['tesseract.min.js', 'worker.min.js']) fs.copyFileSync(require.resolve(`tesseract.js/dist/${file}`), path.join(ocrDir, file))
const coreDir = path.dirname(createRequire(require.resolve('tesseract.js/package.json')).resolve('tesseract.js-core/package.json'))
for (const file of ['tesseract-core-simd-lstm.wasm.js', 'tesseract-core-lstm.wasm.js']) fs.copyFileSync(path.join(coreDir, file), path.join(ocrDir, file))

// Vercel BotID's browser script, bundled for the plain HTML pages.
require('esbuild').buildSync({
  entryPoints: [path.join(root, 'scripts/botid-client.js')],
  outfile: path.join(vendorDir, 'botid.js'),
  bundle: true,
  minify: true,
  format: 'iife',
  target: 'es2019',
  // Decided in the browser by scripts/botid-env.js, since one file serves every environment.
  define: { 'process.env.NODE_ENV': 'globalThis.__HOBWELL_BOTID_ENV__' },
  logLevel: 'warning',
})

// Vercel Blob's browser upload, for photos and videos on the brief page (scripts/blob-upload-client.js).
require('esbuild').buildSync({
  entryPoints: [path.join(root, 'scripts/blob-upload-client.js')],
  outfile: path.join(vendorDir, 'blob-upload.js'),
  bundle: true,
  minify: true,
  format: 'iife',
  target: 'es2019',
  platform: 'browser',
  logLevel: 'warning',
})

// Pages refer to the families as 'Figtree' (body), 'Manrope' and 'Bricolage Grotesque' (headlines and the wordmark),
// so the self-hosted faces keep those names.
const fontsDir = path.join(vendorDir, 'fonts')
fs.mkdirSync(fontsDir, { recursive: true })
const latin = 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD'
const latinExt = 'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF'
const faces = [
  ['Figtree', '@fontsource-variable/figtree', 'figtree', 'wght', 'normal'],
  ['Figtree', '@fontsource-variable/figtree', 'figtree', 'wght', 'italic'],
  ['Manrope', '@fontsource-variable/manrope', 'manrope', 'wght', 'normal'],
  // The hobwell wordmark. The opsz files carry weight too; the wordmark sets opsz 96, the display cut.
  ['Bricolage Grotesque', '@fontsource-variable/bricolage-grotesque', 'bricolage-grotesque', 'opsz', 'normal'],
]
let fontCss = ''
for (const [family, pkg, base, axis, style] of faces) {
  for (const [subset, range] of [['latin', latin], ['latin-ext', latinExt]]) {
    const file = `${base}-${subset}-${axis}-${style}.woff2`
    fs.copyFileSync(path.join(path.dirname(require.resolve(`${pkg}/package.json`)), 'files', file), path.join(fontsDir, file))
    fontCss += `@font-face{font-family:'${family}';font-style:${style};font-display:swap;font-weight:200 800;src:url(/hobwell/vendor/fonts/${file}) format('woff2-variations');unicode-range:${range}}\n`
  }
}
// Stand-ins shown for the instant before the web fonts are ready: Arial resized to each font's measured width,
// height and spacing, so the swap doesn't change the size of anything on the page.
const localArial = "local('Arial'),local('ArialMT'),local('Liberation Sans'),local('Helvetica')"
fontCss += `@font-face{font-family:'Figtree Fallback';src:${localArial};size-adjust:98%;ascent-override:96.94%;descent-override:25.51%;line-gap-override:0%}\n`
fontCss += `@font-face{font-family:'Manrope Fallback';src:${localArial};size-adjust:103.22%;ascent-override:103.66%;descent-override:29.06%;line-gap-override:0%}\n`
fs.writeFileSync(path.join(vendorDir, 'fonts.css'), fontCss)

// Icon names can be built at runtime (e.g. `solar:${name}-linear` or a data-lucide value set
// from script), so collect every quoted token in the pages and keep the names that exist.
// The server-built pages in lib/pages (records, towns, jobs waiting) use icons too.
const serverPagesDir = path.join(root, 'lib/pages')
const html = [
  ...fs.readdirSync(pagesDir).filter(f => f.endsWith('.html')).map(f => fs.readFileSync(path.join(pagesDir, f), 'utf8')),
  ...fs.readdirSync(serverPagesDir).filter(f => f.endsWith('.ts')).map(f => fs.readFileSync(path.join(serverPagesDir, f), 'utf8')),
].join('\n')
const quoted = new Set([...html.matchAll(/['"`]([a-z0-9-]+)['"`]/g)].map(m => m[1]))

const lucide = require('lucide/dist/umd/lucide.js')
const kebab = name => name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').replace(/([a-zA-Z])(\d)/g, '$1-$2').toLowerCase()
const lucideIcons = {}
for (const [name, node] of Object.entries(lucide.icons)) {
  const key = kebab(name)
  if (quoted.has(key)) lucideIcons[key] = Array.isArray(node[2]) ? node[2] : node
}
const lucideRuntime = `(()=>{const I=${JSON.stringify(lucideIcons)};const D={xmlns:'http://www.w3.org/2000/svg',width:24,height:24,viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':2,'stroke-linecap':'round','stroke-linejoin':'round'};const N='http://www.w3.org/2000/svg';const build=(t,a,c)=>{const e=document.createElementNS(N,t);for(const[k,v]of Object.entries(a))e.setAttribute(k,v);(c||[]).forEach(([ct,ca,cc])=>e.appendChild(build(ct,ca,cc)));return e};function createIcons(o={}){const attrs=o.attrs||{};document.querySelectorAll('[data-lucide]').forEach(el=>{const name=el.getAttribute('data-lucide');const node=I[name];if(!node)return;const own={};for(const a of el.attributes)own[a.name]=a.value;const cls=['lucide','lucide-'+name,attrs.class||'',own.class||''].join(' ').trim();const svg=build('svg',{...D,...attrs,...own,class:cls},node);el.replaceWith(svg)})}window.lucide={createIcons,icons:I}})();\n`
fs.writeFileSync(path.join(vendorDir, 'lucide.min.js'), lucideRuntime)

const solar = JSON.parse(fs.readFileSync(require.resolve('@iconify-json/solar/icons.json'), 'utf8'))
const tokens = new Set([
  ...[...html.matchAll(/solar:([a-z0-9-]+)/g)].map(m => m[1]),
  ...[...html.matchAll(/['"`]([a-z0-9-]+)['"`]/g)].flatMap(m => [m[1], `${m[1]}-linear`]),
])
const icons = {}
const aliases = {}
for (const name of tokens) {
  if (solar.icons[name]) icons[name] = solar.icons[name]
  const alias = solar.aliases?.[name]
  if (alias && solar.icons[alias.parent]) {
    aliases[name] = alias
    icons[alias.parent] = solar.icons[alias.parent]
  }
}

const collection = { prefix: 'solar', width: solar.width, height: solar.height, icons, aliases }
const loader = `(()=>{const c=${JSON.stringify(collection)};const add=()=>{const el=customElements.get('iconify-icon');if(el&&el.addCollection){el.addCollection(c);return true}return false};if(!add())customElements.whenDefined('iconify-icon').then(add)})();\n`
fs.writeFileSync(path.join(vendorDir, 'hobwell-icons.js'), loader)
console.log(`Bundled ${Object.keys(icons).length} Solar and ${Object.keys(lucideIcons).length} Lucide icons into public/hobwell/vendor`)

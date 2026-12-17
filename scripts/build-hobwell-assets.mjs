import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..')
const pagesDir = path.join(root, 'public/hobwell')
const vendorDir = path.join(pagesDir, 'vendor')
fs.mkdirSync(vendorDir, { recursive: true })

fs.copyFileSync(require.resolve('iconify-icon/dist/iconify-icon.min.js'), path.join(vendorDir, 'iconify-icon.min.js'))

// Icon names can be built at runtime (e.g. `solar:${name}-linear` or a data-lucide value set
// from script), so collect every quoted token in the pages and keep the names that exist.
const html = fs.readdirSync(pagesDir).filter(f => f.endsWith('.html')).map(f => fs.readFileSync(path.join(pagesDir, f), 'utf8')).join('\n')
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
for (const name of tokens) if (solar.icons[name]) icons[name] = solar.icons[name]

const collection = { prefix: 'solar', width: solar.width, height: solar.height, icons }
const loader = `(()=>{const c=${JSON.stringify(collection)};const add=()=>{const el=customElements.get('iconify-icon');if(el&&el.addCollection){el.addCollection(c);return true}return false};if(!add())customElements.whenDefined('iconify-icon').then(add)})();\n`
fs.writeFileSync(path.join(vendorDir, 'hobwell-icons.js'), loader)
console.log(`Bundled ${Object.keys(icons).length} Solar and ${Object.keys(lucideIcons).length} Lucide icons into public/hobwell/vendor`)

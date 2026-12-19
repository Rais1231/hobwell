import 'server-only'
import { readFile } from 'node:fs/promises'
import path from 'node:path'

// Helpers for pages built on the server from a static HTML template in public/hobwell, so search engines and
// link previews get the finished page. Everything inserted goes through escapeHtml or safeJson.

const templates = new Map<string, Promise<string>>()

/** Reads public/hobwell/<name>.html once per server instance. */
export function loadTemplate(name: string) {
  let template = templates.get(name)
  if (!template) {
    template = readFile(path.join(process.cwd(), 'public', 'hobwell', `${name}.html`), 'utf8')
    templates.set(name, template)
  }
  return template
}

export const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch] as string)

/** JSON inside a <script> tag: escape anything that could close the tag or start a comment. */
export const safeJson = (value: unknown) =>
  JSON.stringify(value).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029')

function setMeta(html: string, attr: 'name' | 'property', key: string, value: string) {
  const tag = `<meta ${attr}="${key}" content="${escapeHtml(value)}">`
  const pattern = new RegExp(`<meta ${attr}="${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}" content="[^"]*">`)
  return pattern.test(html) ? html.replace(pattern, () => tag) : html.replace('</head>', () => `    ${tag}\n  </head>`)
}

// Every replacement that inserts page text uses a function, so "$&", "$'" and the like in a business name are
// inserted literally instead of being read as replacement patterns.

export type PageMeta = { title: string; description: string; url: string; image?: string; noindex?: boolean; jsonLd?: unknown[] }

/** Fills the title, description, share card and canonical link, then swaps the <!--CONTENT--> marker for the body. */
export function renderPage(template: string, meta: PageMeta, body: string) {
  let out = template.replace(/<title>[^<]*<\/title>/, () => `<title>${escapeHtml(meta.title)}</title>`)
  out = setMeta(out, 'name', 'description', meta.description)
  out = setMeta(out, 'property', 'og:title', meta.title)
  out = setMeta(out, 'property', 'og:description', meta.description)
  out = setMeta(out, 'property', 'og:url', meta.url)
  out = setMeta(out, 'name', 'twitter:title', meta.title)
  out = setMeta(out, 'name', 'twitter:description', meta.description)
  if (meta.image) {
    out = setMeta(out, 'property', 'og:image', meta.image)
    out = setMeta(out, 'name', 'twitter:image', meta.image)
  }
  out = setMeta(out, 'property', 'og:image:alt', meta.title)
  if (meta.noindex) out = setMeta(out, 'name', 'robots', 'noindex')
  const canonical = `<link rel="canonical" href="${escapeHtml(meta.url)}">`
  out = /<link rel="canonical" href="[^"]*">/.test(out) ? out.replace(/<link rel="canonical" href="[^"]*">/, () => canonical) : out.replace('</head>', () => `    ${canonical}\n  </head>`)
  const ld = (meta.jsonLd ?? []).map(item => `    <script type="application/ld+json">${safeJson(item)}</script>\n`).join('')
  if (ld) out = out.replace('</head>', () => `${ld}  </head>`)
  return out.replace('<!--CONTENT-->', () => body)
}

export const htmlResponse = (html: string, status = 200, cache = 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400') =>
  new Response(html, { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': cache } })

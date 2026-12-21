import { siteOrigin } from '@/lib/check/public-report'
import { escapeHtml, htmlResponse, loadTemplate, renderPage } from '@/lib/page-template'
import { header, link } from '@/lib/pages/micro-tools'
import { mcpTools } from '@/lib/mcp'

// /developers: how to use Hobwell's open data from code or an AI assistant.
const code = (text: string) => `<pre class="overflow-x-auto rounded-xl bg-[#16302A] p-4 text-[13px] leading-relaxed text-[#FBF1DE]"><code>${escapeHtml(text)}</code></pre>`
const section = (id: string, title: string, body: string) => `<section aria-labelledby="${id}" class="flex flex-col gap-3 border-t border-[#EADFC6] pt-8"><h2 id="${id}" class="font-['Bricolage_Grotesque'] [font-variation-settings:'opsz'_96] text-xl font-bold tracking-[-0.01em]">${title}</h2>${body}</section>`
const p = (html: string) => `<p class="max-w-3xl text-[15px] leading-relaxed text-[#5C6B65]">${html}</p>`

export async function GET(req: Request) {
  const origin = siteOrigin(req)
  const template = await loadTemplate('town')
  const tools = mcpTools.map(t => `<li class="flex flex-col gap-1 rounded-xl border border-[#EADFC6] bg-[#FFFFFF] p-4"><code class="text-sm text-[#1E4A3E]">${escapeHtml(t.name)}</code><span class="text-[15px] leading-relaxed text-[#5C6B65]">${escapeHtml(t.description)}</span></li>`).join('')
  const body = `
    <div class="flex flex-col gap-8 py-10">
      ${header('Developers and AI assistants', 'Hobwell’s open data and tools', 'Check UK companies and quotes, find checked tradespeople and verify work receipts, from code or from an AI assistant. Free, read-only and public data only.')}
      ${section('mcp-title', 'MCP server for AI assistants', `${p('Add Hobwell to any assistant or agent that supports the Model Context Protocol (Streamable HTTP). No key needed.')}${code(`${origin}/mcp`)}<ul class="grid gap-3 sm:grid-cols-2">${tools}</ul>${p('Every result links to the matching hobwell.co.uk page. Company checks are rate limited, as they read the Companies House register live.')}`)}
      ${section('open-title', 'Open listings API', `${p(`Checked businesses that chose to be listed, with their checks and track record, as JSON. Free to mirror and build on. <a href="/open" class="${link}">About the open standard</a>.`)}${code(`GET ${origin}/api/open/v1/trades\nGET ${origin}/api/open/v1/schema`)}`)}
      ${section('receipts-title', 'Verify a work receipt', `${p('Every job a customer signs off on Hobwell gets a signed receipt: a W3C Verifiable Credential, signed with Ed25519 as a compact JWS (<code>vc+jwt</code>). Check it yourself with the public key, or ask Hobwell.')}${code(`GET  ${origin}/.well-known/hobwell-keys.json\nGET  ${origin}/receipt/<id>/credential\nPOST ${origin}/api/receipts/verify   {"jws": "<receipt>"}`)}`)}
      ${section('data-title', 'Open data', `${p(`Building-trade company closures by town, from Companies House, updated daily as CSV. <a href="/research/trade-closures" class="${link}">See the report</a>.`)}${code(`GET ${origin}/research/trade-closures.csv`)}`)}
      ${section('terms-title', 'Fair use', p('Please credit Hobwell with a link, cache where you can, and don’t use the data to contact or market to businesses without their consent. Company data comes from Companies House under the Open Government Licence. Questions: <a href="mailto:hello@hobwell.co.uk" class="text-[#1E4A3E] underline decoration-[#E9A23B] underline-offset-4">hello@hobwell.co.uk</a>.'))}
    </div>`
  return htmlResponse(renderPage(template, { title: 'Developers and AI assistants: Hobwell’s open data, MCP server and APIs — Hobwell', description: 'Use Hobwell from code or an AI assistant: an MCP server, an open listings API, verifiable work receipts and open Companies House data. Free and read-only.', url: `${origin}/developers` }, body))
}

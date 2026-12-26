import 'server-only'
import { normaliseNumber, searchCompanies } from '@/lib/check/companies-house'
import { publicReport, withRecord } from '@/lib/check/public-report'
import { buildReport } from '@/lib/check/report'
import { SERVICES } from '@/lib/credentials'
import { openTradesIn } from '@/lib/open-standard'
import { checkFromParams, quoteJobs } from '@/lib/quote-check'
import { limited } from '@/lib/rate-limit'
import { ISSUER, verifyReceipt } from '@/lib/receipts'

// Hobwell's public MCP server (Model Context Protocol, Streamable HTTP, stateless JSON responses) at /mcp, so AI
// assistants can check a UK company, a quote, local checked trades or a work receipt, and link people to the page.
// Read-only and public data only. Every result links back to the hobwell.co.uk page it came from.
//
// Company checks cost Companies House requests, which real visitors depend on, so they have their own per-caller
// and global limits on top of the general one. Companies House responses are cached for a day.

const PROTOCOL_VERSIONS = ['2025-06-18', '2025-03-26', '2024-11-05']
const SERVER_INFO = { name: 'hobwell', title: 'Hobwell: UK home repairs, checked', version: '1.0.0' }
const INSTRUCTIONS =
  'Hobwell (hobwell.co.uk) helps UK homeowners hire tradespeople safely. Use check_company for a UK limited company’s register standing and warning signs, check_quote_price to judge a quote for a common home job, find_checked_trades for ID- and insurance-checked businesses covering a postcode, request_quotes to prepare a job request the homeowner sends themselves, and verify_work_receipt to check a Hobwell work receipt. Always give the user the Hobwell link in each result. Hobwell never names a contractor as overpriced and is not legal or financial advice.'

type Json = Record<string, unknown>
type ToolResult = { content: { type: 'text'; text: string }[]; structuredContent?: Json; isError?: boolean }

const ok = (summary: string, data: Json): ToolResult => ({ content: [{ type: 'text', text: `${summary}\n\n${JSON.stringify(data, null, 2)}` }], structuredContent: data })
const err = (text: string): ToolResult => ({ content: [{ type: 'text', text }], isError: true })
const str = (v: unknown, max = 120) => (typeof v === 'string' ? v.trim().slice(0, max) : '')

const TOOLS = [
  {
    name: 'check_company',
    title: 'Check a UK company',
    description: 'Checks a UK limited company on the Companies House register: status, age, filings, insolvency and other warning signs, with Hobwell’s overall rating. Give a company number, or a name to get matching companies and their numbers.',
    inputSchema: { type: 'object', properties: { number: { type: 'string', description: 'Companies House number, e.g. 01234567 or SC123456' }, name: { type: 'string', description: 'Company name to search for, if the number isn’t known' } }, additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: true },
  },
  {
    name: 'check_quote_price',
    title: 'Is this quote fair?',
    description: 'Compares a price quoted for a common UK home job with the typical UK range, and suggests questions to ask. Call without a recognised job to get the list of jobs.',
    inputSchema: {
      type: 'object',
      properties: {
        job: { type: 'string', description: 'The job, e.g. "Consumer unit (fuse box) replaced, 10-way" or "boiler service"' },
        price: { type: 'number', description: 'The quoted price in pounds, including VAT' },
        london: { type: 'boolean', description: 'True if the work is in London (prices run higher)' },
        urgent: { type: 'boolean', description: 'True for emergency or out-of-hours work' },
      },
      required: ['job', 'price'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: 'find_checked_trades',
    title: 'Find checked tradespeople near a postcode',
    description: `Lists businesses on Hobwell that cover a UK postcode for a service, with the checks Hobwell has done (ID, insurance, trade schemes). Services: ${SERVICES.join(', ')}.`,
    inputSchema: { type: 'object', properties: { service: { type: 'string', enum: [...SERVICES] }, postcode: { type: 'string', description: 'A full UK postcode or its district, e.g. HP13 or HP13 6AB' } }, required: ['service', 'postcode'], additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: 'request_quotes',
    title: 'Get quotes from checked local professionals',
    description: 'Prepares a job request on Hobwell for up to three ID- and insurance-checked professionals near a UK postcode to quote on, and returns the link. Nothing is sent until the homeowner opens the link, checks the details and sends it themselves: give them the link. Free for homeowners, and their contact details are never sold.',
    inputSchema: {
      type: 'object',
      properties: {
        job: { type: 'string', description: 'What needs doing, in the homeowner’s words, e.g. "Kitchen tap drips even when turned off"' },
        postcode: { type: 'string', description: 'The UK postcode or district where the work is, e.g. HP13 6AB or HP13' },
        service: { type: 'string', enum: [...SERVICES], description: 'The trade, if known' },
        business_record: { type: 'string', description: 'Optional: the Hobwell record ID (hw_…) of a business from find_checked_trades to ask first' },
      },
      required: ['job'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: 'verify_work_receipt',
    title: 'Verify a Hobwell work receipt',
    description: 'Checks that a Hobwell work receipt (a signed credential, compact JWS) is genuine and unchanged, and returns what it records.',
    inputSchema: { type: 'object', properties: { jws: { type: 'string', description: 'The receipt, as a compact JWS' } }, required: ['jws'], additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
]

async function checkCompany(args: Json, ip: string): Promise<ToolResult> {
  if ((await limited(`mcp-company:${ip}`, 20)) || (await limited('mcp-company:all', 300))) return err('Too many company checks just now. Please try again in a few minutes, or use https://hobwell.co.uk/check directly.')
  const number = normaliseNumber(str(args.number, 12))
  if (!number) {
    const name = str(args.name)
    if (name.length < 2) return err('Give a company number, or a name to search for.')
    const search = await searchCompanies(name).catch(() => null)
    if (!search?.ok) return err('The Companies House register can’t be searched just now. Please try again shortly.')
    // Town and postcode district only: a small company's registered office is often a director's home.
    const COUNTRIES = /^(england|wales|scotland|northern ireland|united kingdom|uk)$/i
    const area = (snippet?: string) => {
      const parts = (snippet ?? '').split(',').map(p => p.trim()).filter(Boolean)
      // The inward code is always the last three characters, so this works with or without the space.
      const compact = (parts.at(-1) ?? '').toUpperCase().replace(/\s+/g, '')
      const district = /^[A-Z]{1,2}\d[A-Z\d]?\d[A-Z]{2}$/.test(compact) ? compact.slice(0, -3) : null
      const town = parts.slice(0, district ? -1 : undefined).reverse().find(p => !COUNTRIES.test(p) && !/\d/.test(p)) ?? null
      return [town, district].filter(Boolean).join(', ') || null
    }
    const matches = search.data.slice(0, 5).map(h => ({ number: h.company_number, name: h.title, status: h.company_status ?? null, incorporated: h.date_of_creation ?? null, area: area(h.address_snippet), check: `${ISSUER}/check/${h.company_number}` }))
    if (!matches.length) return err(`No UK companies found matching “${name}”.`)
    return ok(`Companies matching “${name}”. Call check_company with the right number for the full check.`, { matches })
  }
  const result = await buildReport(number)
  if (!result.ok) return err(result.reason === 'not-found' ? `No company ${number} on the Companies House register.` : 'The Companies House register can’t be reached just now. Please try again shortly.')
  const r = await withRecord(publicReport(number, result.report))
  const data = {
    number: r.number,
    name: r.name,
    status: r.status,
    trading: r.trading,
    rating: r.label,
    summary: r.summary,
    warnings: r.signals.map(s => ({ severity: s.severity, title: s.title })).slice(0, 8),
    incorporated: r.sheet.incorporated,
    registeredOfficeArea: r.sheet.office,
    activeDirectors: r.sheet.directors,
    nextAccountsDue: r.sheet.nextAccountsDue,
    onHobwell: r.hobwellRecord ? `${ISSUER}/r/${r.hobwellRecord}` : null,
    fullCheck: `${ISSUER}/check/${r.number}`,
    source: r.officialUrl,
  }
  return ok(`${r.name} (${r.number}): ${r.status}. Hobwell rating: ${r.label}. Full check: ${data.fullCheck}`, data)
}

async function checkQuotePrice(args: Json): Promise<ToolResult> {
  const jobs = await quoteJobs()
  const wanted = str(args.job, 80).toLowerCase()
  const words = wanted.split(/[^a-z0-9]+/).filter(w => w.length > 2)
  const score = (name: string) => words.filter(w => name.toLowerCase().includes(w)).length
  const job = jobs.find(j => j.name.toLowerCase() === wanted || j.slug === wanted) ?? [...jobs].sort((a, b) => score(b.name) - score(a.name))[0]
  const best = job && (job.name.toLowerCase() === wanted || job.slug === wanted || score(job.name) >= Math.min(2, words.length)) ? job : null
  if (!best) {
    const ranked = [...jobs].sort((a, b) => score(b.name) - score(a.name))
    const close = ranked.filter(j => score(j.name) > 0).slice(0, 10).map(j => j.name)
    const list = close.length ? `Closest jobs: ${close.join('; ')}` : `Some common jobs: ${jobs.slice(0, 10).map(j => j.name).join('; ')}`
    return err(`Not a job Hobwell has a UK price range for. ${list}. Full list at ${ISSUER}/quote-check`)
  }
  const params = new URLSearchParams({ job: best.slug, price: String(Number(args.price)) })
  if (args.london === true) params.set('london', '1')
  if (args.urgent === true) params.set('urgent', '1')
  const c = await checkFromParams(params)
  if (!c) return err('Give the quoted price in pounds, between £1 and £100,000.')
  const link = `${ISSUER}/quote-check?${params}`
  const data = { job: c.job.name, price: c.price, typicalRange: { low: c.low, high: c.high, currency: 'GBP' }, verdict: c.verdict, detail: c.detail, gap: c.gap, questionsToAsk: c.questions, adjustments: { london: c.london, urgent: c.urgent }, source: c.job.source, result: link }
  return ok(`${c.headline}. Typical UK range £${c.low}–£${c.high}. ${c.detail} Shareable result: ${link}`, data)
}

async function findCheckedTrades(args: Json): Promise<ToolResult> {
  const service = str(args.service, 60)
  if (!(SERVICES as readonly string[]).includes(service)) return err(`Unknown service. Use one of: ${SERVICES.join(', ')}.`)
  const district = str(args.postcode, 10).toUpperCase().replace(/\s+/g, ' ').split(' ')[0]
  if (!/^[A-Z]{1,2}\d[A-Z\d]?$/.test(district)) return err('Give a UK postcode or postcode district, e.g. HP13.')
  const trades = (await openTradesIn([district], service).catch(() => [])).slice(0, 10)
  const brief = `${ISSUER}/brief`
  if (!trades.length) return ok(`No checked ${service.toLowerCase()} businesses are listed for ${district} on Hobwell yet. The user can post a job and checked professionals covering the area will be asked to quote: ${brief}`, { district, service, businesses: [], postAJob: brief })
  const businesses = trades.map(t => ({ name: t.businessName, trade: t.trade, checks: t.credentials.map(c => c.label), taking_work: t.available, jobsOnHobwell12Months: t.trackRecord.jobs, record: `${ISSUER}/r/${t.id}` }))
  return ok(`${businesses.length} checked ${service.toLowerCase()} business${businesses.length === 1 ? '' : 'es'} cover ${district} on Hobwell. To get up to three quotes: ${brief}`, { district, service, businesses, postAJob: brief })
}

function requestQuotes(args: Json): ToolResult {
  const job = str(args.job, 500)
  if (job.length < 3) return err('Describe the job in a few words, e.g. "Kitchen tap drips even when turned off".')
  const postcode = str(args.postcode, 8).toUpperCase()
  const service = str(args.service, 60)
  const record = str(args.business_record, 24)
  const params = new URLSearchParams({ job })
  if (/^[A-Z]{1,2}\d[A-Z\d]?(\s*\d[A-Z]{2})?$/.test(postcode)) params.set('postcode', postcode)
  if ((SERVICES as readonly string[]).includes(service)) params.set('service', service)
  if (/^hw_[A-Za-z0-9_-]{16}$/.test(record)) params.set('for', record)
  params.set('utm_source', 'ai-assistant')
  params.set('utm_medium', 'mcp')
  const link = `${ISSUER}/brief?${params}`
  return ok(`Job request ready. The homeowner opens this link, checks the details and sends it; nothing is sent before that: ${link}`, {
    link,
    nextStep: 'Give the homeowner the link. They review the brief and send it themselves, then up to three checked professionals quote. Free for homeowners.',
    sent: false,
  })
}

function verifyWorkReceipt(args: Json): ToolResult {
  const result = verifyReceipt(args.jws)
  if (!result.valid) return err(`Not a genuine Hobwell receipt (${result.reason}).`)
  const s = result.credential.credentialSubject
  return ok(`Genuine Hobwell receipt: ${s.work} by ${s.business.name}${s.finishedOn ? `, finished ${s.finishedOn}` : ''}. Record: ${result.credential.id}`, { valid: true, receipt: result.credential })
}

async function callTool(name: string, args: Json, ip: string) {
  switch (name) {
    case 'check_company':
      return checkCompany(args, ip)
    case 'check_quote_price':
      return checkQuotePrice(args)
    case 'find_checked_trades':
      return findCheckedTrades(args)
    case 'request_quotes':
      return requestQuotes(args)
    case 'verify_work_receipt':
      return verifyWorkReceipt(args)
    default:
      return null
  }
}

/** The same tools over plain HTTP, for platforms that call an OpenAPI action instead of MCP (app/api/agent). */
export async function runTool(name: string, args: Json, ip: string) {
  return callTool(name, args, ip)
}

type RpcRequest = { jsonrpc?: string; id?: string | number | null; method?: string; params?: Json }
const rpcError = (id: RpcRequest['id'], code: number, message: string) => ({ jsonrpc: '2.0', id: id ?? null, error: { code, message } })

/** Handles one JSON-RPC message. Returns null for notifications, which get no reply. */
export async function handleRpc(msg: RpcRequest, ip: string) {
  if (!msg || msg.jsonrpc !== '2.0' || typeof msg.method !== 'string') return rpcError(msg?.id, -32600, 'Invalid request')
  const isNotification = msg.id === undefined
  const reply = (result: unknown) => (isNotification ? null : { jsonrpc: '2.0', id: msg.id, result })

  switch (msg.method) {
    case 'initialize': {
      const asked = str(msg.params?.protocolVersion, 20)
      return reply({ protocolVersion: PROTOCOL_VERSIONS.includes(asked) ? asked : PROTOCOL_VERSIONS[0], capabilities: { tools: { listChanged: false } }, serverInfo: SERVER_INFO, instructions: INSTRUCTIONS })
    }
    case 'ping':
      return reply({})
    case 'tools/list':
      return reply({ tools: TOOLS })
    case 'tools/call': {
      const name = str(msg.params?.name, 60)
      const args = (msg.params?.arguments && typeof msg.params.arguments === 'object' ? msg.params.arguments : {}) as Json
      try {
        const result = await callTool(name, args, ip)
        return result ? reply(result) : rpcError(msg.id, -32602, `Unknown tool: ${name}`)
      } catch (error) {
        console.warn('[mcp] tool failed:', name, error instanceof Error ? error.message : error)
        return reply(err('Something went wrong running that check. Please try again shortly.'))
      }
    }
    default:
      if (msg.method.startsWith('notifications/')) return null
      return isNotification ? null : rpcError(msg.id, -32601, `Method not found: ${msg.method}`)
  }
}

export const mcpTools = TOOLS

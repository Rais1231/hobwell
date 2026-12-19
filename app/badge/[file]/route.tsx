import { badgeFacts, badgeHeaders, badgeSvg } from '@/lib/badge'
import { pngBadge } from '@/lib/badge-png'
import { normaliseNumber } from '@/lib/check/companies-house'
import { openTrades } from '@/lib/open-standard'
import { clientIp, limited } from '@/lib/rate-limit'

// The live accountability badge by Companies House number: /badge/<number>.svg for websites, and
// /badge/<number>.png for email signatures, since most email apps won't show SVG images.
// Only a company claimed by a listed business (opted in, ID and insurance checked) has a badge.

const FILE = /^([0-9A-Za-z]{1,8})\.(svg|png)$/

export async function GET(req: Request, { params }: { params: Promise<{ file: string }> }) {
  const match = (await params).file.slice(0, 20).match(FILE)
  const number = match ? normaliseNumber(match[1]) : null
  if (!match || !number) return new Response('Not found', { status: 404 })
  if (await limited(`badge:${clientIp(req)}`, 300)) return new Response('Too many requests', { status: 429, headers: { 'Retry-After': '600' } })
  const trade = (await openTrades()).find(t => t.companyNumber === number)
  if (!trade) return new Response('Not found', { status: 404, headers: { 'Cache-Control': 'public, max-age=300' } })
  const facts = await badgeFacts(trade)
  if (match[2] === 'svg') return new Response(badgeSvg(facts), { headers: badgeHeaders('image/svg+xml; charset=utf-8') })
  return pngBadge(facts)
}

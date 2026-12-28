import { getUserId } from '@/lib/auth'
import { chReady } from '@/lib/check/companies-house'
import { siteOrigin } from '@/lib/check/public-report'
import { isStaff } from '@/lib/matching'
import { sitesFor } from '@/lib/new-sites'
import { postcardCandidates, postcardsPdf, postcardStats } from '@/lib/postcards'

// Staff only: new trade companies to send a postcard to, and the printable PDF of their cards (lib/postcards.ts).
const noStore = { 'Cache-Control': 'private, no-store' }
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: noStore })

async function staff(req: Request, needsCompaniesHouse = true) {
  const userId = await getUserId(req)
  if (!userId) return json({ error: 'signed-out' }, 401)
  if (!(await isStaff(userId))) return json({ error: 'forbidden' }, 403)
  if (needsCompaniesHouse && !chReady()) return json({ error: 'unavailable' }, 503)
  return null
}

export async function GET(req: Request) {
  const summary = new URL(req.url).searchParams.get('summary') === '1'
  const denied = await staff(req, !summary)
  if (denied) return denied
  if (summary) return json({ stats: await postcardStats() })
  const items = await postcardCandidates()
  const sites = await sitesFor(items.map(i => i.number))
  return json({ items: items.map(i => ({ ...i, site: sites.get(i.number) ?? null })) })
}

export const maxDuration = 60

export async function POST(req: Request) {
  const denied = await staff(req)
  if (denied) return denied
  let numbers: unknown = null
  try {
    numbers = ((await req.json()) as { numbers?: unknown } | null)?.numbers ?? null
  } catch {}
  const result = await postcardsPdf(numbers, siteOrigin(req))
  if (!result.pdf) return json({ error: 'nothing-to-print', skipped: result.skipped }, 400)
  return new Response(Buffer.from(result.pdf), {
    headers: {
      ...noStore,
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="hobwell-postcards-${new Date().toISOString().slice(0, 10)}.pdf"`,
      'X-Printed': String(result.printed.length),
      'X-Skipped': encodeURIComponent(JSON.stringify(result.skipped)),
    },
  })
}

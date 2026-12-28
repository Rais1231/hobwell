import { searchCompanies } from '@/lib/check/companies-house'
import { matchOnRegister } from '@/lib/check/shared-page'
import { clientIp, limited } from '@/lib/rate-limit'

// GET ?name=…&postcode=… → the Companies House company a business name refers to, for pages that don't show a
// number (used by the Hobwell Contractor Check extension). A confident match comes back as `number` (exact registered
// name: "… Ltd" anywhere, otherwise with its registered office in the postcode's district); otherwise up to five
// live companies with that name for the person to choose from. Public register data only.
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET, OPTIONS', 'Cache-Control': 'no-store' }

export async function GET(req: Request) {
  if (await limited(`verify-find:${clientIp(req)}`, 60)) return Response.json({ error: 'rate-limited' }, { status: 429, headers: cors })
  const params = new URL(req.url).searchParams
  const name = (params.get('name') ?? '').replace(/\s+/g, ' ').trim().slice(0, 120)
  const postcode = (params.get('postcode') ?? '').toUpperCase().replace(/[^A-Z0-9 ]/g, '').trim().slice(0, 10) || null
  if (name.length < 2) return Response.json({ error: 'name-required' }, { status: 400, headers: cors })
  const number = await matchOnRegister({ name, postcode, telephone: null, number: null, website: null }).catch(() => null)
  if (number) return Response.json({ number, candidates: [] }, { headers: cors })
  const search = await searchCompanies(name).catch(() => null)
  if (!search?.ok) return Response.json({ error: 'unavailable' }, { status: 503, headers: cors })
  const candidates = search.data
    .filter(h => h.company_status === 'active')
    .slice(0, 5)
    .map(h => ({ number: h.company_number, name: h.title, incorporated: h.date_of_creation ?? null, area: (h.address_snippet ?? '').split(',').slice(-2).join(',').trim() || null }))
  return Response.json({ number: null, candidates }, { headers: cors })
}

export function OPTIONS() {
  return new Response(null, { status: 204, headers: cors })
}

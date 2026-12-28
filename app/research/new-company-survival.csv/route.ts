import { survivalCsv } from '@/lib/pages/research'
import { survivalReport } from '@/lib/research/survival'

export const maxDuration = 120

const UNAVAILABLE = () => new Response('Companies House is unavailable just now. Please try again in a few minutes.\n', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', 'Retry-After': '300' } })
const CACHE = 'public, max-age=600, s-maxage=86400, stale-while-revalidate=604800'

export async function GET() {
  try {
    const report = await survivalReport()
    return new Response(survivalCsv(report), { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="hobwell-new-company-survival-${report.generatedAt.slice(0, 10)}.csv"`, 'Cache-Control': CACHE } })
  } catch {
    return UNAVAILABLE()
  }
}

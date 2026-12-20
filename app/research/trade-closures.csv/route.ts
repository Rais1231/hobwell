import { closuresCsv } from '@/lib/pages/research'
import { closuresReport } from '@/lib/research/closures'

export const maxDuration = 120

export async function GET() {
  try {
    const report = await closuresReport()
    return new Response(closuresCsv(report), {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="hobwell-trade-closures-${report.to}.csv"`,
        'Cache-Control': 'public, max-age=600, s-maxage=86400, stale-while-revalidate=604800',
      },
    })
  } catch {
    return new Response('Companies House is unavailable just now. Please try again in a few minutes.\n', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', 'Retry-After': '300' } })
  }
}

import { costIndexPage } from '@/lib/pages/cost-pages'

// /cost on the new design (lib/pages/cost-pages.ts). Rollback: import costIndexPage from '@/lib/pages/cost'
// (the old page, which takes the site origin) and wrap it in htmlResponse.
export async function GET() {
  return new Response(await costIndexPage(), { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=0, s-maxage=3600' } })
}

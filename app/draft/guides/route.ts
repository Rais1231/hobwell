import { guidesHubPage } from '@/lib/pages/guide-page'

// Draft of the redesigned guides hub (lib/pages/guide-page.ts). Not indexed; replaces /guides at launch.
export function GET() {
  return new Response(guidesHubPage(), { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } })
}

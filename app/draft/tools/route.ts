import { toolsHubPage } from '@/lib/pages/tools-page'

// Draft of the redesigned tools hub (lib/pages/tools-page.ts). Not indexed; replaces /tools at launch.
export function GET() {
  return new Response(toolsHubPage(), { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } })
}

import { privacyPage } from '@/lib/pages/privacy-page'

// Draft of the redesigned /privacy page (lib/pages/privacy-page.ts). Not indexed; replaces /privacy at launch once
// the open legal items in runs/2026-12-31-legal-pages.md are confirmed.
export function GET() {
  return new Response(privacyPage(), { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } })
}

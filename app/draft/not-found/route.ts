import { notFoundPage } from '@/lib/pages/error-pages'

// Draft of the redesigned page-not-found page (lib/pages/error-pages.ts). Replaces app/not-found.tsx at launch.
export function GET() {
  return new Response(notFoundPage(), { status: 404, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } })
}

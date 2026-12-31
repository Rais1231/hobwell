import { quoteCheckerPage } from '@/lib/pages/quote-checker'

// Draft of the redesigned quote checker (lib/pages/quote-checker.ts). Not indexed; replaces /tools/quote-analyser at launch.
export function GET() {
  return new Response(quoteCheckerPage(), { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } })
}

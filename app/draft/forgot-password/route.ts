import { passwordPage } from '@/lib/pages/password-pages'

// Draft of the redesigned /forgot-password page (lib/pages/password-pages.ts). Not indexed; replaces /hobwell/reset.html at launch.
export function GET() {
  return new Response(passwordPage('forgot'), { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } })
}

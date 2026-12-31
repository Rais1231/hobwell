import { authPage } from '@/lib/pages/auth-page'

// Draft of the redesigned /sign-up page (lib/pages/auth-page.ts). Not indexed; replaces /hobwell/auth.html at launch.
export function GET() {
  return new Response(authPage('sign-up'), { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } })
}

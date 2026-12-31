import { accountPage } from '@/lib/pages/account-page'

// Draft of the redesigned /account page (lib/pages/account-page.ts). Not indexed; replaces /hobwell/account.html at launch.
export function GET() {
  return new Response(accountPage(), { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } })
}

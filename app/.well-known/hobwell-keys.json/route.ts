import { publicKeys } from '@/lib/receipts'

// Hobwell's public signing keys (JWKS), for checking signed work receipts without trusting hobwell.co.uk's pages.
export function GET() {
  return Response.json(publicKeys(), { headers: { 'Cache-Control': 'public, max-age=3600', 'Access-Control-Allow-Origin': '*' } })
}

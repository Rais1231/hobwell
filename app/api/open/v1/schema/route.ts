import { OPEN_SCHEMA } from '@/lib/open-standard'

export function GET() {
  return Response.json(OPEN_SCHEMA, {
    headers: { 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'public, max-age=3600, s-maxage=86400', 'Content-Type': 'application/schema+json' },
  })
}

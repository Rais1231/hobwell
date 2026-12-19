import { getUserId } from '@/lib/auth'
import { exportFor } from '@/lib/export'
import { limited } from '@/lib/rate-limit'

const noStore = { 'Cache-Control': 'private, no-store' }

// Downloads everything Hobwell holds about the signed-in person, and only them.
export async function GET(req: Request) {
  const userId = await getUserId(req)
  if (!userId) return Response.json({ error: 'signed-out' }, { status: 401, headers: noStore })
  if (await limited(`export:${userId}`, 10, 3600)) return Response.json({ error: 'rate-limited' }, { status: 429, headers: noStore })

  const data = await exportFor(userId)
  if (!data) return Response.json({ error: 'not-found' }, { status: 404, headers: noStore })

  const day = new Date().toISOString().slice(0, 10)
  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      ...noStore,
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': `attachment; filename="hobwell-export-${day}.json"`,
    },
  })
}

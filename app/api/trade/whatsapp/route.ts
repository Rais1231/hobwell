import { eq } from 'drizzle-orm'
import { getUserId } from '@/lib/auth'
import { db } from '@/lib/db'
import { tradeAccount } from '@/lib/db/schema'
import { limited } from '@/lib/rate-limit'
import { optIn, optOut, waNumber, whatsappReady, whatsappStatus } from '@/lib/whatsapp'

// A tradesperson's "new jobs on WhatsApp" switch. Uses the mobile number on their Hobwell profile.
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } })

async function trade(req: Request) {
  const userId = await getUserId(req)
  if (!userId) return { error: json({ error: 'signed-out' }, 401) }
  const [account] = await db.select({ phone: tradeAccount.phone }).from(tradeAccount).where(eq(tradeAccount.userId, userId)).limit(1)
  if (!account) return { error: json({ error: 'not-a-trade-account' }, 403) }
  return { userId, number: waNumber(account.phone) }
}

const masked = (n: string | null | undefined) => (n ? `07••• ••${n.slice(-4, -3)} ${n.slice(-3)}` : null)

export async function GET(req: Request) {
  const who = await trade(req)
  if ('error' in who) return who.error
  const status = await whatsappStatus(who.userId)
  return json({ ready: await whatsappReady(), on: Boolean(status?.on), number: masked(who.number), mobile: Boolean(who.number) })
}

export async function POST(req: Request) {
  const who = await trade(req)
  if ('error' in who) return who.error
  if (await limited(`whatsapp-optin:${who.userId}`, 10)) return json({ error: 'rate-limited' }, 429)
  if (!(await whatsappReady())) return json({ error: 'not-configured' }, 503)
  if (!who.number) return json({ error: 'not-a-mobile' }, 400)
  await optIn(who.userId, who.number, 'trade')
  return json({ on: true, number: masked(who.number) })
}

export async function DELETE(req: Request) {
  const who = await trade(req)
  if ('error' in who) return who.error
  await optOut(who.userId)
  return json({ on: false })
}

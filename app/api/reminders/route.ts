import { eq } from 'drizzle-orm'
import { getUserId } from '@/lib/auth'
import { db } from '@/lib/db'
import { tradeAccount } from '@/lib/db/schema'
import { limited } from '@/lib/rate-limit'
import { addReminders, completeReminder, listReminders, parseReminder, removeReminder, setReminderEmails, type ReminderInput } from '@/lib/reminders'

const noStore = { 'Cache-Control': 'private, no-store' }
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: noStore })

// A person's own check-ins. Every read and change is scoped to the signed-in user.
export async function GET(req: Request) {
  const userId = await getUserId(req)
  if (!userId) return json({ error: 'signed-out' }, 401)
  return json(await listReminders(userId))
}

export async function POST(req: Request) {
  const userId = await getUserId(req)
  if (!userId) return json({ error: 'signed-out' }, 401)
  if (await limited(`reminders:${userId}`, 60)) return json({ error: 'rate-limited' }, 429)

  let body: Record<string, unknown> = {}
  try {
    const parsed = (await req.json()) as unknown
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) body = parsed as Record<string, unknown>
  } catch {}

  switch (body.action) {
    case 'add': {
      if (!Array.isArray(body.items) || !body.items.length || body.items.length > 60) return json({ error: 'bad-items' }, 400)
      const items: ReminderInput[] = []
      for (const raw of body.items) {
        const parsed = parseReminder(raw)
        if (!parsed.ok) return json({ error: parsed.reason }, 400)
        items.push(parsed.value)
      }
      // The kind comes from the account, never the request: trade check-ins only for trade accounts.
      const [trade] = await db.select({ userId: tradeAccount.userId }).from(tradeAccount).where(eq(tradeAccount.userId, userId)).limit(1)
      const result = await addReminders(userId, trade && body.kind === 'trade' ? 'trade' : 'home', items)
      if (!result.ok) return json({ error: result.reason }, 409)
      return json({ ...result.value, ...(await listReminders(userId)) })
    }
    case 'done':
    case 'remove': {
      if (!Number.isInteger(body.id)) return json({ error: 'bad-id' }, 400)
      const result = body.action === 'done' ? await completeReminder(userId, body.id as number) : await removeReminder(userId, body.id as number)
      if (!result.ok) return json({ error: result.reason }, 404)
      return json(await listReminders(userId))
    }
    case 'emails': {
      if (typeof body.enabled !== 'boolean') return json({ error: 'bad-setting' }, 400)
      await setReminderEmails(userId, body.enabled)
      return json(await listReminders(userId))
    }
    default:
      return json({ error: 'unknown-action' }, 400)
  }
}

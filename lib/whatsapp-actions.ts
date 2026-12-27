import 'server-only'
import { and, eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { briefMatch } from '@/lib/db/schema'
import { declineMatch } from '@/lib/matching'
import { readDeclineToken, usersForNumber } from '@/lib/whatsapp'

// What a tap on a WhatsApp button does. Kept apart from lib/whatsapp.ts because lib/matching.ts imports that file.

export type DeclineResult = 'declined' | 'not-open' | 'not-yours'

/**
 * "Not for me" on a new-job message. The token must be signed for a business that turned WhatsApp on with the
 * number the tap came from, and only that business's own match is passed on, under declineMatch's usual rules.
 */
export async function declineFromWhatsApp(number: string, token: string): Promise<DeclineResult> {
  for (const userId of await usersForNumber(number)) {
    const briefId = readDeclineToken(token, userId)
    if (briefId === null) continue
    const [match] = await db.select({ id: briefMatch.id }).from(briefMatch).where(and(eq(briefMatch.briefId, briefId), eq(briefMatch.tradeUserId, userId))).limit(1)
    if (!match) return 'not-open'
    return (await declineMatch(userId, match.id)).ok ? 'declined' : 'not-open'
  }
  return 'not-yours'
}

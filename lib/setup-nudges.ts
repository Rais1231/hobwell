import 'server-only'
import { and, asc, eq, isNull, lt, or } from 'drizzle-orm'
import { BASE_CREDENTIALS } from '@/lib/credentials'
import { db } from '@/lib/db'
import { tradeAccount, user } from '@/lib/db/schema'
import { sendEmail } from '@/lib/email'
import { setupNudgeEmail } from '@/lib/email-templates'
import { readiness } from '@/lib/matching'

// "Finish setting up" emails. A business that signs up and stops partway never gets a job and never appears to
// homeowners or AI assistants, so once a day this tells it exactly what's left: at most two emails ever, the first a
// day after sign-up and the second at least four days later. It stays quiet while Hobwell's team is reviewing a
// document they sent (that's on us, not them), and stops for good once they're checked and listed.

const DAY = 86_400_000
const MAX_NUDGES = 2
const PER_RUN = 100

const STEPS: Record<string, { title: string; text: string; href: string; cta: string }> = {
  areas: { title: 'Choose the postcodes you cover', text: 'Jobs are matched by postcode district, e.g. HP13.', href: '/trade#trade-setup', cta: 'Add areas' },
  services: { title: 'Pick the work you take on', text: 'So you only get jobs you actually do.', href: '/trade#trade-setup', cta: 'Add services' },
  phone: { title: 'Add a business phone number', text: 'Shared only with a customer who chooses you.', href: '/trade#trade-setup', cta: 'Add phone' },
  card: { title: 'Add a card for match fees', text: 'You’re only charged when a customer chooses you, and refunded if they don’t reply within 7 days.', href: '/trade#billing', cta: 'Add a card' },
  identity: { title: 'Send your ID check', text: 'The last 4 characters of your passport or driving licence number.', href: '/trade#ready', cta: 'Add ID' },
  insurance: { title: 'Send your public liability insurance', text: 'Insurer and policy number. We confirm it with the insurer.', href: '/trade#ready', cta: 'Add insurance' },
  company: { title: 'Sort out your Companies House record', text: 'The register shows your company as not active. Jobs restart once it’s active again.', href: '/trade#trade-setup', cta: 'See details' },
}

/** What a business still has to do itself, or null while Hobwell is reviewing something it sent. */
export function setupTodo(missing: string[], credentials: { type: string; status: string }[]) {
  const waitingOnUs = BASE_CREDENTIALS.some(type => missing.includes(type) && credentials.some(c => c.type === type && c.status === 'pending'))
  const theirs = missing.filter(step => !((BASE_CREDENTIALS as readonly string[]).includes(step) && credentials.some(c => c.type === step && c.status === 'pending')))
  if (!theirs.length && waitingOnUs) return null
  return theirs.filter(step => STEPS[step])
}

type Plan = { kind: 'finished' } | { kind: 'wait' } | { kind: 'listing' } | { kind: 'steps'; steps: string[] }

/** What to send a business, from its readiness: nothing yet, its remaining steps, the listing switch, or never again. */
export function planNudge(state: { ready: boolean; missing: string[]; credentials: { type: string; status: string }[] }, listed: boolean): Plan {
  if (state.ready) return listed ? { kind: 'finished' } : { kind: 'listing' }
  const steps = setupTodo(state.missing, state.credentials)
  return steps === null || !steps.length ? { kind: 'wait' } : { kind: 'steps', steps }
}

export async function sendSetupNudges(link: (path: string) => string) {
  const now = Date.now()
  const due = await db
    .select({ userId: tradeAccount.userId, businessName: tradeAccount.businessName, openDirectory: tradeAccount.openDirectory, setupNudges: tradeAccount.setupNudges, createdAt: tradeAccount.createdAt })
    .from(tradeAccount)
    .where(and(lt(tradeAccount.setupNudges, MAX_NUDGES), lt(tradeAccount.createdAt, new Date(now - DAY)), or(isNull(tradeAccount.setupNudgedAt), lt(tradeAccount.setupNudgedAt, new Date(now - 4 * DAY)))))
    .orderBy(asc(tradeAccount.createdAt))
    .limit(PER_RUN)

  let sent = 0
  for (const account of due) {
    const state = await readiness(account.userId).catch(() => null)
    if (!state) continue
    const done = (count: number) => db.update(tradeAccount).set({ setupNudges: count, setupNudgedAt: new Date() }).where(eq(tradeAccount.userId, account.userId))
    const plan = planNudge(state, account.openDirectory)
    if (plan.kind === 'finished') {
      await done(MAX_NUDGES)
      continue
    }
    if (plan.kind === 'wait') continue
    const [person] = await db.select({ name: user.name, email: user.email, emailVerified: user.emailVerified }).from(user).where(eq(user.id, account.userId)).limit(1)
    if (!person?.email || !person.emailVerified) continue
    const items = plan.kind === 'steps' ? plan.steps.map(step => ({ ...STEPS[step], href: link(STEPS[step].href) })) : []
    const delivered = await sendEmail({ to: person.email, ...setupNudgeEmail(person, { name: account.businessName }, items, plan.kind === 'listing', link) }).catch(() => false)
    if (!delivered) continue
    await done(account.setupNudges + 1)
    sent++
  }
  return sent
}

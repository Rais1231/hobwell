import 'server-only'
import { betterAuth } from 'better-auth'
import { haveIBeenPwned } from 'better-auth/plugins'
import { and, eq, inArray, or } from 'drizzle-orm'
import { db, pool } from '@/lib/db'
import { briefMatch, familyHelper, invoice, jobBrief, savedCompany, slotOffer, tradeAccount, tradeBilling, tradeCredential, tradeSlot } from '@/lib/db/schema'
import { sendEmail } from '@/lib/email'
import { confirmEmail, passwordChangedEmail, resetPasswordEmail, welcomeEmail, type RenderedEmail } from '@/lib/email-templates'

const baseURL =
  process.env.BETTER_AUTH_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : process.env.V0_RUNTIME_URL)

const siteLink = (path: string) => `${(baseURL ?? 'https://hobwell.co.uk').replace(/\/$/, '')}${path}`

const send = (to: string, email: RenderedEmail) => sendEmail({ to, ...email })

export const auth = betterAuth({
  database: pool,
  baseURL,
  // Confirming is encouraged but never required to sign in, so nobody is locked out by a lost email.
  // The first link doubles as the welcome email; later requests get the short version. Links are never logged.
  emailVerification: {
    sendOnSignUp: true,
    autoSignInAfterVerification: true,
    expiresIn: 60 * 60 * 24,
    sendVerificationEmail: async ({ user, url }) => {
      const justJoined = Date.now() - new Date(user.createdAt).getTime() < 10 * 60_000
      await send(user.email, justJoined ? welcomeEmail(user, url, siteLink) : confirmEmail(user, url, siteLink))
    },
  },
  // Login-attempt limits are kept in the database so they hold across every server instance.
  rateLimit: {
    enabled: process.env.NODE_ENV === 'production',
    storage: 'database',
    window: 60,
    max: 100,
    customRules: {
      '/sign-in/email': { window: 60, max: 5 },
      '/sign-up/email': { window: 60 * 60, max: 10 },
      '/request-password-reset': { window: 60 * 60, max: 5 },
      '/reset-password': { window: 60 * 15, max: 10 },
      '/send-verification-email': { window: 60 * 60, max: 5 },
      // Every page asks whether you're signed in; that must never be limited.
      '/get-session': false,
    },
  },
  // Rejects passwords that appear in known data breaches. Only the first 5 characters of the password's hash leave the server.
  plugins: [haveIBeenPwned({ customPasswordCompromisedMessage: 'That password has appeared in a data breach elsewhere, so it isn’t safe to use. Please choose a different one.' })],
  emailAndPassword: {
    enabled: true,
    autoSignIn: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    resetPasswordTokenExpiresIn: 60 * 60,
    revokeSessionsOnPasswordReset: true,
    // The link carries a one-time token, so it is never logged.
    sendResetPassword: async ({ user, url }) => {
      await send(user.email, resetPasswordEmail(user, url, siteLink))
    },
    onPasswordReset: async ({ user }) => {
      await send(user.email, passwordChangedEmail(user, siteLink))
    },
  },
  user: {
    deleteUser: {
      enabled: true,
      afterDelete: async deleted => {
        // A customer waiting on this tradesperson to approve a fee gets their other quotes back.
        const waitingOnThem = db
          .select({ briefId: briefMatch.briefId })
          .from(briefMatch)
          .where(and(eq(briefMatch.tradeUserId, deleted.id), eq(briefMatch.status, 'awaiting_fee')))
        await db
          .update(jobBrief)
          .set({ status: 'open', updatedAt: new Date() })
          .where(and(inArray(jobBrief.id, waitingOnThem), eq(jobBrief.status, 'awaiting_fee')))
        // A tradesperson leaving mid-job: open quotes become unavailable so no customer is left waiting on them.
        await db
          .update(briefMatch)
          .set({ status: 'unavailable', updatedAt: new Date() })
          .where(and(eq(briefMatch.tradeUserId, deleted.id), inArray(briefMatch.status, ['sent', 'quoted', 'awaiting_fee'])))
        await db.delete(savedCompany).where(eq(savedCompany.userId, deleted.id))
        await db.delete(tradeAccount).where(eq(tradeAccount.userId, deleted.id))
        // Match fee records are kept as payment records; the link to the saved card is removed.
        await db.delete(tradeBilling).where(eq(tradeBilling.userId, deleted.id))
        await db.delete(tradeCredential).where(eq(tradeCredential.userId, deleted.id))
        // Invoices hold the customer's email and address, so they go with the business, like its quote links.
        await db.delete(invoice).where(eq(invoice.tradeUserId, deleted.id))
        // Free slots the business offered, and the homeowner links for them.
        const slots = db.select({ id: tradeSlot.id }).from(tradeSlot).where(eq(tradeSlot.tradeUserId, deleted.id))
        await db.delete(slotOffer).where(inArray(slotOffer.slotId, slots))
        await db.delete(tradeSlot).where(eq(tradeSlot.tradeUserId, deleted.id))
        // A customer's briefs go too; their matches are removed with them.
        await db.delete(jobBrief).where(eq(jobBrief.userId, deleted.id))
        // Family helper links on either side: their helpers, and anyone they were helping.
        await db.delete(familyHelper).where(or(eq(familyHelper.userId, deleted.id), eq(familyHelper.helperUserId, deleted.id)))
      },
    },
  },
  trustedOrigins: [
    ...(process.env.NODE_ENV === 'development'
      ? [
          'http://localhost:3000',
          ...(process.env.V0_RUNTIME_URL ? [process.env.V0_RUNTIME_URL] : []),
          ...(process.env.V0_DEV_APP_URL ? [process.env.V0_DEV_APP_URL] : []),
          ...(process.env.V0_BUILD_URL ? [process.env.V0_BUILD_URL] : []),
          ...(process.env.V0_SANDBOX_URL ? [process.env.V0_SANDBOX_URL] : []),
        ]
      : []),
    ...(process.env.NODE_ENV === 'production'
      ? [
          ...(process.env.VERCEL_URL ? [`https://${process.env.VERCEL_URL}`] : []),
          ...(process.env.VERCEL_PROJECT_PRODUCTION_URL ? [`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`] : []),
        ]
      : []),
  ],
  // Long enough that a tradesperson who only opens Hobwell when a job email arrives is still signed in.
  // Each visit renews it; a password reset signs out every device.
  session: {
    expiresIn: 60 * 60 * 24 * 60, // 60 days
    updateAge: 60 * 60 * 24, // 1 day
  },
  ...(process.env.NODE_ENV === 'development'
    ? {
        advanced: {
          // Required by the cross-site v0 preview iframe. Without these
          // attributes, login succeeds but the next request appears signed out.
          defaultCookieAttributes: {
            sameSite: 'none' as const,
            secure: true,
          },
        },
      }
    : {
        advanced: {
          // Vercel sets this header itself and overwrites any value a visitor sends, so attempts are counted per real visitor.
          ipAddress: { ipAddressHeaders: ['x-real-ip'] },
        },
      }),
})

export async function getUserId(request: Request) {
  const current = await auth.api.getSession({ headers: request.headers })
  return current?.user?.id ?? null
}

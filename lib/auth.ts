import 'server-only'
import { betterAuth } from 'better-auth'
import { eq } from 'drizzle-orm'
import { db, pool } from '@/lib/db'
import { savedCompany } from '@/lib/db/schema'
import { sendEmail } from '@/lib/email'

const firstName = (name: string) => name.trim().split(/\s+/)[0]?.replace(/[^\p{L}'-]/gu, '').slice(0, 30) || 'there'

const baseURL =
  process.env.BETTER_AUTH_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : process.env.V0_RUNTIME_URL)

const siteLink = (path: string) => `${(baseURL ?? 'https://hobwell.co.uk').replace(/\/$/, '')}${path}`

async function sendWelcome(user: { email: string; name: string }) {
  await sendEmail({
    to: user.email,
    subject: 'Welcome to Hobwell',
    text: `Hi ${firstName(user.name)},

Welcome to Hobwell. Your account is ready.

Here’s what you can do with it:

• Check a business before you pay it. You’ll see what the official record says in seconds, then press Save to keep it on your list.
  ${siteLink('/check')}

• Use the free tools: check whether a quote is fair, make a home emergency card for the fridge, or write a firm letter when a job goes wrong.
  ${siteLink('/tools')}

• See your saved companies any time in your account.
  ${siteLink('/account')}

Questions, or something not working? Just reply to this email. A real person reads every one.

Hobwell`,
  })
}

export const auth = betterAuth({
  database: pool,
  baseURL,
  databaseHooks: {
    user: {
      create: {
        // A failed welcome email never blocks sign-up; sendEmail logs and returns false instead of throwing.
        after: async user => {
          await sendWelcome(user)
        },
      },
    },
  },
  emailAndPassword: {
    enabled: true,
    autoSignIn: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    resetPasswordTokenExpiresIn: 60 * 60,
    revokeSessionsOnPasswordReset: true,
    // The link carries a one-time token, so it is never logged.
    sendResetPassword: async ({ user, url }) => {
      await sendEmail({
        to: user.email,
        subject: 'Reset your Hobwell password',
        text: `Hi ${firstName(user.name)},\n\nSomeone asked to reset the password for your Hobwell account. If it was you, choose a new one here. The link works for an hour:\n\n${url}\n\nIf it wasn’t you, you can ignore this email. Your password won’t change.\n\nHobwell`,
      })
    },
    onPasswordReset: async ({ user }) => {
      await sendEmail({
        to: user.email,
        subject: 'Your Hobwell password was changed',
        text: `Hi ${firstName(user.name)},\n\nThe password for your Hobwell account has just been changed, and you’ve been signed out everywhere else.\n\nIf this wasn’t you, reply to this email straight away and we’ll help you secure your account.\n\nHobwell`,
      })
    },
  },
  user: {
    deleteUser: {
      enabled: true,
      afterDelete: async deleted => {
        await db.delete(savedCompany).where(eq(savedCompany.userId, deleted.id))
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
  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 days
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
    : {}),
})

export async function getUserId(request: Request) {
  const current = await auth.api.getSession({ headers: request.headers })
  return current?.user?.id ?? null
}

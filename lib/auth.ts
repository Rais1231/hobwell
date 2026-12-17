import 'server-only'
import { betterAuth } from 'better-auth'
import { eq } from 'drizzle-orm'
import { db, pool } from '@/lib/db'
import { savedCompany } from '@/lib/db/schema'
import { sendEmail } from '@/lib/email'
import { passwordChangedEmail, resetPasswordEmail, welcomeEmail, type RenderedEmail } from '@/lib/email-templates'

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
  databaseHooks: {
    user: {
      create: {
        // A failed welcome email never blocks sign-up; sendEmail logs and returns false instead of throwing.
        after: async user => {
          await send(user.email, welcomeEmail(user, siteLink))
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

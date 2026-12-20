import 'server-only'
import { auth } from '@/lib/auth'

/** Whether a browser request came from one of the app's own trusted origins (the same list sign-in uses). */
export async function isTrustedAppOrigin(request: Request): Promise<boolean> {
  const origin = request.headers.get('origin')
  if (!origin || origin === 'null') return false
  const context = await auth.$context
  return context.trustedOrigins.includes(origin)
}

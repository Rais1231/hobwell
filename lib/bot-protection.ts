import 'server-only'
import { checkBotId } from 'botid/server'
import protectedRoutes from './bot-protected.json'

/** True when this request is for an action the browser script tags for Vercel BotID (see bot-protected.json). */
export function isProtected(request: Request) {
  const { pathname } = new URL(request.url)
  return protectedRoutes.some(route => route.method === request.method && route.path === pathname)
}

/**
 * Vercel BotID: an invisible check that the request came from a real browser, verified on the server.
 * Only call it for routes in bot-protected.json, otherwise every visitor looks like a bot.
 * It always passes in local development. If the check itself fails, the visitor is let through
 * rather than locked out; the rate limits still apply.
 *
 * BOTID_MODE (a Vercel environment variable) switches it without a code change:
 * unset or "enforce" blocks bots, "monitor" only logs them, "off" skips the check.
 */
export async function isBot() {
  const mode = (process.env.BOTID_MODE ?? 'enforce').toLowerCase()
  if (mode === 'off') return false
  try {
    const verification = await checkBotId()
    if (verification.isBot && mode === 'monitor') {
      console.warn('[botid] Would have blocked a request (monitor mode).')
      return false
    }
    return verification.isBot
  } catch (error) {
    console.warn('[botid] Check failed; allowing the request.', error instanceof Error ? error.message : '')
    return false
  }
}

export const botResponse = () =>
  Response.json({ error: 'bot-detected', message: 'We couldn’t confirm this request came from a person. Please refresh the page and try again.' }, { status: 403 })

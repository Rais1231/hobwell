import { auth } from '@/lib/auth'
import { botResponse, isBot, isProtected } from '@/lib/bot-protection'
import { toNextJsHandler } from 'better-auth/next-js'

const handler = toNextJsHandler(auth)

// People take a few seconds to fill in the sign-up form; scripts submit it almost instantly.
const MIN_SIGN_UP_MS = 1500

const turnedAway = () =>
  Response.json({ error: 'sign-up-rejected', message: 'We couldn’t create an account with those details.' }, { status: 400 })

/** Checks the sign-up form's hidden traps, then passes the request on without them. */
async function screenSignUp(request: Request) {
  let body: Record<string, unknown>
  try {
    body = (await request.json()) as Record<string, unknown>
  } catch {
    return { rejected: true as const }
  }
  const { website, formTime, ...rest } = body ?? {}
  // `website` is a field people never see; `formTime` is how long the form was open, sent by the page.
  const filledHiddenField = typeof website === 'string' && website.trim() !== ''
  const tooFast = typeof formTime !== 'number' || !Number.isFinite(formTime) || formTime < MIN_SIGN_UP_MS
  if (filledHiddenField || tooFast) return { rejected: true as const }

  const headers = new Headers(request.headers)
  headers.delete('content-length')
  return { rejected: false as const, request: new Request(request.url, { method: 'POST', headers, body: JSON.stringify(rest) }) }
}

export const GET = handler.GET

export async function POST(request: Request) {
  if (isProtected(request) && (await isBot())) return botResponse()

  if (new URL(request.url).pathname === '/api/auth/sign-up/email') {
    const screened = await screenSignUp(request)
    if (screened.rejected) return turnedAway()
    return handler.POST(screened.request)
  }
  return handler.POST(request)
}

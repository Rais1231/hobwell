import 'server-only'

// Meta Conversions API: the server-side copy of the browser Pixel's CompleteRegistration, so a sign-up still counts
// when an ad blocker or browser tracking protection stops the Pixel's own request. Meta merges the two copies by
// event_id, so each sign-up counts once.
//
// Consent: it only sends when the visitor accepted advertising cookies, which site-nav.js mirrors into the
// first-party `hobwell_ads=1` cookie. It sends the IP address, browser user agent and Meta's own _fbp/_fbc cookies
// for matching, and never a name, email, phone number, brief or quote.
//
// Needs META_PIXEL_ID and META_CAPI_ACCESS_TOKEN (Events Manager > Settings > Conversions API > Generate access token).
// Without either, nothing is sent. Failures are logged and never affect the sign-up.

const API_VERSION = 'v27.0'
const EVENT_ID = /^[A-Za-z0-9-]{8,80}$/
const SOURCE_PATHS = new Set(['/sign-up', '/trade', '/join'])

const cookie = (header: string, name: string) => {
  for (const part of header.split(';')) {
    const [key, ...value] = part.trim().split('=')
    if (key === name) return decodeURIComponent(value.join('='))
  }
  return ''
}

export const validEventId = (value: unknown): value is string => typeof value === 'string' && EVENT_ID.test(value)

/** The page the sign-up happened on, reduced to origin + path so no query string is ever sent. */
function sourceUrl(req: Request, origin: string) {
  try {
    const referer = new URL(req.headers.get('referer') ?? '')
    if (referer.origin === origin && SOURCE_PATHS.has(referer.pathname)) return `${origin}${referer.pathname}`
  } catch {}
  return `${origin}/sign-up`
}

export async function sendRegistration(req: Request, origin: string, eventId: string) {
  const pixel = (process.env.META_PIXEL_ID ?? '').trim()
  const token = (process.env.META_CAPI_ACCESS_TOKEN ?? '').trim()
  if (!/^\d{8,20}$/.test(pixel) || !token) return
  const cookies = req.headers.get('cookie') ?? ''
  if (cookie(cookies, 'hobwell_ads') !== '1') return

  const ip = (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || req.headers.get('x-real-ip') || ''
  const userData: Record<string, string> = {}
  if (ip) userData.client_ip_address = ip
  const agent = req.headers.get('user-agent')
  if (agent) userData.client_user_agent = agent.slice(0, 500)
  for (const name of ['_fbp', '_fbc'] as const) {
    const value = cookie(cookies, name)
    if (/^fb\.\d\.\d+\.[\w-]+$/.test(value)) userData[name.slice(1)] = value
  }

  const body = new URLSearchParams({
    data: JSON.stringify([
      {
        event_name: 'CompleteRegistration',
        event_time: Math.floor(Date.now() / 1000),
        event_id: eventId,
        action_source: 'website',
        event_source_url: sourceUrl(req, origin),
        user_data: userData,
        custom_data: { content_name: 'Trade account' },
      },
    ]),
    access_token: token,
  })
  try {
    const res = await fetch(`https://graph.facebook.com/${API_VERSION}/${pixel}/events`, { method: 'POST', body, signal: AbortSignal.timeout(8000) })
    if (!res.ok) console.warn('[meta-capi] CompleteRegistration not accepted:', res.status, (await res.text()).slice(0, 300))
  } catch (error) {
    console.warn('[meta-capi] CompleteRegistration not sent:', error instanceof Error ? error.message : error)
  }
}

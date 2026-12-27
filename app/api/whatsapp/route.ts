import { whatsappReady } from '@/lib/whatsapp'

/** Whether WhatsApp updates are switched on, so forms only offer them when they'll actually be sent. */
export function GET() {
  return Response.json({ ready: whatsappReady() }, { headers: { 'Cache-Control': 'public, max-age=300' } })
}

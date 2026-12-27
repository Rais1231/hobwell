import { whatsappReady } from '@/lib/whatsapp'

/** Whether WhatsApp updates are switched on, so forms only offer them when they'll actually be sent. */
export async function GET() {
  return Response.json({ ready: await whatsappReady() }, { headers: { 'Cache-Control': 'public, max-age=300' } })
}

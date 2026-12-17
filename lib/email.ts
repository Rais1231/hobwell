import 'server-only'
import { Resend } from 'resend'

// Sends from hello@ on the domain verified in Resend, matching hobwell.co.uk. Stays off without a key and domain.
const domain = () => process.env.RESEND_EMAIL_DOMAIN?.trim() ?? ''
const sender = () => (domain() ? `Hobwell <hello@${domain()}>` : '')

export const emailReady = () => Boolean(process.env.RESEND_API_KEY && sender())

export async function sendEmail(email: { to: string; subject: string; text: string; html?: string }) {
  if (!emailReady()) {
    console.warn('[email] Not sent: RESEND_API_KEY or RESEND_EMAIL_DOMAIN is missing.')
    return false
  }
  try {
    const resend = new Resend(process.env.RESEND_API_KEY)
    const { error } = await resend.emails.send({ from: sender(), to: email.to, subject: email.subject, text: email.text, ...(email.html ? { html: email.html } : {}), replyTo: `hello@${domain()}` })
    if (error) {
      console.error('[email] Send failed:', error.name, error.message)
      return false
    }
    return true
  } catch (error) {
    console.error('[email] Send failed:', error instanceof Error ? error.message : error)
    return false
  }
}

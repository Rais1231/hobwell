import 'server-only'
import { Resend } from 'resend'
import { EMAIL_LOGO_PNG_BASE64 } from '@/lib/email-logo'
import { LOGO_CID } from '@/lib/email-templates'

// Sends from hello@ on the domain verified in Resend, matching hobwell.co.uk. Stays off without a key and domain.
const domain = () => process.env.RESEND_EMAIL_DOMAIN?.trim() ?? ''
const sender = () => (domain() ? `Hobwell <hello@${domain()}>` : '')

export const emailReady = () => Boolean(process.env.RESEND_API_KEY && sender())

export async function sendEmail(email: { to: string; subject: string; text: string; html?: string }) {
  if (!emailReady()) {
    console.warn('[email] Not sent: RESEND_API_KEY or RESEND_EMAIL_DOMAIN is missing.')
    return false
  }
  const usesLogo = Boolean(email.html?.includes(`cid:${LOGO_CID}`))
  try {
    const resend = new Resend(process.env.RESEND_API_KEY)
    const { error } = await resend.emails.send({
      from: sender(),
      to: email.to,
      subject: email.subject,
      text: email.text,
      ...(email.html ? { html: email.html } : {}),
      ...(usesLogo ? { attachments: [{ filename: 'hobwell.png', content: EMAIL_LOGO_PNG_BASE64, contentType: 'image/png', contentId: LOGO_CID }] } : {}),
      replyTo: `hello@${domain()}`,
    })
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

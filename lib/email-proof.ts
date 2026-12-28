import 'server-only'
import { dkimVerify, type DNSResolver } from 'mailauth'
import { simpleParser } from 'mailparser'
import { dmarcPolicy, registeredOn, type Dmarc } from '@/lib/check/domain-facts'
import { lookupSite } from '@/lib/check/site-lookup'

// Proof that a quote email really came from the business's own mail server. A forwarded email has lost the builder's
// signature (it carries the homeowner's), so this reads an email forwarded *as an attachment* (.eml), which keeps
// the original exactly as sent, DKIM-Signature included. The signature is verified here, against the public key the
// sending domain publishes in DNS, so it doesn't rely on any "pass" header someone could have typed into the email.
//
// What a pass means: the sending domain's mail server signed this exact email, and its From address belongs to that
// domain. Then the domain's own website is read for a company number, which UK law requires a company to show, so
// "builder.co.uk sent this" can become "company 12345678 sent this". Nothing is kept.

const FREE_MAIL = new Set(['gmail.com', 'googlemail.com', 'outlook.com', 'hotmail.com', 'hotmail.co.uk', 'live.com', 'live.co.uk', 'msn.com', 'yahoo.com', 'yahoo.co.uk', 'icloud.com', 'me.com', 'mac.com', 'aol.com', 'btinternet.com', 'sky.com', 'talktalk.net', 'virginmedia.com', 'protonmail.com', 'proton.me', 'gmx.com', 'gmx.co.uk', 'mail.com', 'zoho.com', 'yandex.com'])

export type EmailProof = {
  /** verified: signed by the From domain's own server. other-signer: signed, but by another domain (e.g. a mailing
   *  service). changed: a signature is there but no longer matches, so the email was altered after sending.
   *  unverifiable: the key couldn't be found or checked (often an old email after a key change). unsigned: no signature. */
  status: 'verified' | 'other-signer' | 'changed' | 'unverifiable' | 'unsigned'
  fromDomain: string | null
  signer: string | null
  freeMail: boolean
  sentOn: string | null
  /** Company numbers shown on the From domain's website (only looked up for a verified, non-free-mail domain). */
  siteCompanies: string[]
  /** The From domain's DMARC policy and registration date (business domains only). */
  dmarc: Dmarc | null
  domainRegistered: string | null
}

export type OriginalEmail = { proof: EmailProof; text: string; pdfs: Uint8Array[] }

const aligned = (signer: string, domain: string) => signer === domain || domain.endsWith(`.${signer}`) || signer.endsWith(`.${domain}`)

/** `resolver` is for tests only: a DNS lookup that returns a test key. */
export async function readOriginalEmail(eml: Buffer, resolver?: DNSResolver): Promise<OriginalEmail | null> {
  let parsed
  try {
    parsed = await simpleParser(eml, { skipImageLinks: true, skipTextToHtml: true })
  } catch {
    return null
  }
  const fromAddress = parsed.from?.value?.[0]?.address?.toLowerCase() ?? ''
  const fromDomain = fromAddress.split('@')[1] || null
  let status: EmailProof['status'] = 'unsigned'
  let signer: string | null = null
  try {
    const { results } = (await dkimVerify(eml, resolver ? { resolver } : undefined)) as { results?: { signingDomain?: string; status?: { result?: string; comment?: string } }[] }
    const passes = (results ?? []).filter(r => r.status?.result === 'pass')
    const own = fromDomain ? passes.find(r => r.signingDomain && aligned(r.signingDomain.toLowerCase(), fromDomain)) : undefined
    // mailauth reports a body that no longer matches its signature as "neutral" with this comment, not "fail".
    const altered = (r: { status?: { result?: string; comment?: string } }) => r.status?.result === 'fail' || /body hash did not verify/i.test(r.status?.comment ?? '')
    if (own) [status, signer] = ['verified', own.signingDomain!.toLowerCase()]
    else if (passes.length) [status, signer] = ['other-signer', passes[0].signingDomain?.toLowerCase() ?? null]
    else if ((results ?? []).some(altered)) status = 'changed'
    else if ((results ?? []).some(r => r.status?.result && r.status.result !== 'none')) status = 'unverifiable'
  } catch {
    status = 'unverifiable'
  }
  const freeMail = Boolean(fromDomain && FREE_MAIL.has(fromDomain))
  const siteCompanies =
    status === 'verified' && fromDomain && !freeMail
      ? await lookupSite(`https://${fromDomain}`)
          .then(r => (r.ok ? r.companies.map(c => c.number) : []))
          .catch(() => [])
      : []
  const pdfs = (parsed.attachments ?? [])
    .filter(a => a.contentType === 'application/pdf' && a.size <= 5 * 1024 * 1024)
    .slice(0, 3)
    .map(a => new Uint8Array(a.content))
  const text = (parsed.text ?? '').trim() || (typeof parsed.html === 'string' ? parsed.html.replace(/<[^>]+>/g, ' ') : '')
  const [dmarc, domainRegistered] = fromDomain && !freeMail ? await Promise.all([dmarcPolicy(fromDomain).catch(() => null), registeredOn(fromDomain).catch(() => null)]) : [null, null]
  return { proof: { status, fromDomain, signer, freeMail, sentOn: parsed.date ? parsed.date.toISOString().slice(0, 10) : null, siteCompanies, dmarc, domainRegistered }, text, pdfs }
}

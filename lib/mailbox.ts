// Email addresses that reach the same inbox should count as the same person. Used wherever a customer's email
// stands for a real, separate person, e.g. confirming a job on a business's public record.

// Public providers: sharing one of these domains says nothing about who owns an address.
const PUBLIC_PROVIDERS = new Set([
  'gmail.com', 'googlemail.com', 'outlook.com', 'hotmail.com', 'hotmail.co.uk', 'live.com', 'live.co.uk', 'msn.com',
  'yahoo.com', 'yahoo.co.uk', 'ymail.com', 'icloud.com', 'me.com', 'mac.com', 'aol.com', 'aol.co.uk',
  'btinternet.com', 'sky.com', 'virginmedia.com', 'talktalk.net', 'plus.com', 'protonmail.com', 'proton.me', 'gmx.com', 'gmx.co.uk',
])

const parts = (email: string) => {
  const at = email.trim().toLowerCase().lastIndexOf('@')
  return at < 1 ? null : { local: email.trim().toLowerCase().slice(0, at), domain: email.trim().toLowerCase().slice(at + 1) }
}

/** One key per real inbox: drops +tags everywhere, and the dots Gmail ignores. */
export function mailboxKey(email: string) {
  const p = parts(email)
  if (!p) return email.trim().toLowerCase()
  const domain = p.domain === 'googlemail.com' ? 'gmail.com' : p.domain
  let local = p.local.split('+')[0]
  if (domain === 'gmail.com') local = local.replace(/\./g, '')
  return `${local}@${domain}`
}

/**
 * True when two addresses are the same inbox, or share a private domain (a business's own domain usually
 * routes any address to the same people, so another address there isn't an independent customer).
 */
export function sameOwner(a: string, b: string) {
  if (mailboxKey(a) === mailboxKey(b)) return true
  const pa = parts(a)
  const pb = parts(b)
  return Boolean(pa && pb && pa.domain === pb.domain && !PUBLIC_PROVIDERS.has(pa.domain))
}

// Branded HTML emails with a plain-text twin. Table layout and inline styles, because many mail apps ignore <style> and flexbox.

import { payeeSentences } from '@/lib/invoice-bank'
import type { PlanningSummary } from '@/lib/planning'
import type { QuoteAnalysis } from '@/lib/quote-inbox'

export type RenderedEmail = { subject: string; html: string; text: string }

// The site palette (public/hobwell/home-new.css): navy text, blue buttons and links, the green "fine" accent of the
// logo's dot, white paper and grey surfaces. Moved from the old green, marigold and cream on 1 Jan 2027 with the logo.
const C = {
  ink: '#161B24',
  muted: '#4F5866',
  deep: '#1F5FBF',
  cap: '#4F5866',
  sage: '#2E7D4F',
  paper: '#FFFFFF',
  surface: '#F2F4F7',
  line: '#DCE1E8',
  white: '#FFFFFF',
}
const FONT = "'DM Sans', 'Helvetica Neue', Helvetica, Arial, sans-serif"
const HEADING_FONT = "'Bricolage Grotesque', 'Helvetica Neue', Helvetica, Arial, sans-serif"

const esc = (value: string) =>
  value.replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch] as string)

export const firstName = (name: string) => name.trim().split(/\s+/)[0]?.replace(/[^\p{L}'-]/gu, '').slice(0, 30) || 'there'

type Block =
  | { type: 'p'; text: string }
  | { type: 'button'; label: string; href: string }
  | { type: 'fallback-link'; href: string }
  | { type: 'list'; items: { title: string; text: string; href: string; cta: string }[] }
  | { type: 'note'; text: string }
  | { type: 'link-line'; text: string; label: string; href: string }

function renderBlock(block: Block): { html: string; text: string } {
  switch (block.type) {
    case 'p':
      return {
        html: `<p style="margin:0 0 18px;font-family:${FONT};font-size:16px;line-height:1.6;color:${C.muted};">${esc(block.text)}</p>`,
        text: block.text,
      }
    case 'button':
      return {
        html: `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 26px;"><tr><td bgcolor="${C.deep}" style="border-radius:999px;background:${C.deep};">
          <a href="${esc(block.href)}" style="display:inline-block;padding:15px 28px;font-family:${FONT};font-size:16px;line-height:1;color:${C.white};text-decoration:none;border-radius:999px;">${esc(block.label)}&nbsp;&nbsp;&rarr;</a>
        </td></tr></table>`,
        text: `${block.label}: ${block.href}`,
      }
    case 'fallback-link':
      return {
        html: `<p style="margin:0 0 22px;font-family:${FONT};font-size:13px;line-height:1.6;color:${C.muted};">Button not working? Copy this link into your browser:<br><a href="${esc(block.href)}" style="color:${C.deep};word-break:break-all;">${esc(block.href)}</a></p>`,
        text: '',
      }
    case 'list':
      return {
        html: `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:4px 0 24px;border-top:1px solid ${C.line};">${block.items
          .map(
            item => `<tr><td style="padding:18px 0;border-bottom:1px solid ${C.line};">
              <p style="margin:0 0 4px;font-family:${FONT};font-size:16px;line-height:1.4;color:${C.ink};">${esc(item.title)}</p>
              <p style="margin:0 0 8px;font-family:${FONT};font-size:14px;line-height:1.6;color:${C.muted};">${esc(item.text)}</p>
              <a href="${esc(item.href)}" style="font-family:${FONT};font-size:14px;color:${C.deep};text-decoration:underline;text-decoration-color:${C.sage};text-underline-offset:4px;">${esc(item.cta)}&nbsp;&rarr;</a>
            </td></tr>`,
          )
          .join('')}</table>`,
        text: block.items.map(item => `• ${item.title}. ${item.text}\n  ${item.href}`).join('\n\n'),
      }
    case 'link-line':
      return {
        html: `<p style="margin:0 0 22px;font-family:${FONT};font-size:15px;line-height:1.6;color:${C.muted};">${esc(block.text)} <a href="${esc(block.href)}" style="color:${C.deep};text-decoration:underline;text-decoration-color:${C.sage};text-underline-offset:4px;">${esc(block.label)}&nbsp;&rarr;</a></p>`,
        text: `${block.text} ${block.label}: ${block.href}`,
      }
    case 'note':
      return {
        html: `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:4px 0 22px;"><tr><td style="padding:16px 18px;border-radius:12px;background:${C.surface};font-family:${FONT};font-size:14px;line-height:1.6;color:${C.ink};">${esc(block.text)}</td></tr></table>`,
        text: block.text,
      }
  }
}

// The logo travels as an inline attachment, so it shows even when remote images are blocked or the site is private.
export const LOGO_CID = 'hobwell-logo'

function layout(opts: { subject: string; preheader: string; eyebrow: string; heading: string; greeting: string; blocks: Block[]; reason: string; siteUrl: string; logoSrc?: string }): RenderedEmail {
  const parts = opts.blocks.map(renderBlock)
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>${esc(opts.subject)}</title>
</head>
<body style="margin:0;padding:0;background:${C.surface};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:${C.surface};">${esc(opts.preheader)}&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.surface}" style="background:${C.surface};">
  <tr><td align="center" style="padding:36px 16px 48px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;">
      <tr><td style="padding:0 8px 22px;">
        <a href="${esc(opts.siteUrl)}" style="text-decoration:none;"><img src="${esc(opts.logoSrc ?? `cid:${LOGO_CID}`)}" width="160" height="27" alt="hobwell." style="display:block;width:160px;height:27px;border:0;outline:none;text-decoration:none;font-family:${HEADING_FONT};font-size:28px;line-height:27px;color:${C.ink};"></a>
      </td></tr>
      <tr><td bgcolor="${C.paper}" style="background:${C.paper};border:1px solid ${C.line};border-radius:20px;padding:40px 36px 18px;">
        <p style="margin:0 0 14px;font-family:${FONT};font-size:12px;line-height:1.4;letter-spacing:1.6px;text-transform:uppercase;color:${C.cap};font-weight:600;"><span style="color:${C.sage};">&#9679;</span>&nbsp; ${esc(opts.eyebrow)}</p>
        <h1 style="margin:0 0 22px;font-family:${HEADING_FONT};font-size:30px;line-height:1.12;font-weight:800;letter-spacing:-0.8px;color:${C.ink};">${esc(opts.heading)}</h1>
        <p style="margin:0 0 18px;font-family:${FONT};font-size:16px;line-height:1.6;color:${C.ink};">${esc(opts.greeting)}</p>
        ${parts.map(p => p.html).join('\n        ')}
        <p style="margin:6px 0 22px;font-family:${FONT};font-size:16px;line-height:1.6;color:${C.ink};">Hobwell</p>
      </td></tr>
      <tr><td style="padding:22px 8px 0;font-family:${FONT};font-size:12px;line-height:1.6;color:${C.muted};">
        ${esc(opts.reason)} Questions? Just reply. A real person reads every one.<br>
        Hobwell · Started in High Wycombe. Made for homes across the UK.
      </td></tr>
    </table>
  </td></tr>
</table>
</body>
</html>`

  const text = [opts.greeting, ...parts.map(p => p.text).filter(Boolean), 'Hobwell', '—', `${opts.reason} Questions? Just reply. A real person reads every one.`].join('\n\n')
  return { subject: opts.subject, html, text }
}

const welcomeList = (link: (path: string) => string): Block => ({
  type: 'list',
  items: [
    { title: 'Check a business before you pay it', text: 'See what the official record says in seconds, then press Save to keep it on your list.', href: link('/check'), cta: 'Check a business' },
    { title: 'Use the free tools', text: 'Check whether a quote is fair, make a home emergency card for the fridge, or write a firm letter when a job goes wrong.', href: link('/tools'), cta: 'Open the free tools' },
    { title: 'Find your saved companies', text: 'Everything you save is waiting in your account, with its latest verdict.', href: link('/account'), cta: 'Go to your account' },
  ],
})

/** Sent on sign-up: welcomes the person and asks them to confirm their email, in one message. */
export function welcomeEmail(user: { name: string }, confirmUrl: string, link: (path: string) => string): RenderedEmail {
  return layout({
    subject: 'Welcome to Hobwell: please confirm your email',
    preheader: 'Your account is ready. One quick tap to confirm your email.',
    eyebrow: 'Your account',
    heading: 'Welcome to Hobwell.',
    greeting: `Hi ${firstName(user.name)},`,
    blocks: [
      { type: 'p', text: 'Your account is ready. One quick thing first: confirm this is your email address, so password resets and updates reach you. The link works for 24 hours.' },
      { type: 'button', label: 'Confirm my email', href: confirmUrl },
      { type: 'fallback-link', href: confirmUrl },
      { type: 'p', text: 'Here’s what you can do with your account.' },
      welcomeList(link),
      { type: 'note', text: 'Homes don’t come with a handbook. Hello, Hobwell. A dripping tap, a boiler having an off day, that little thing you’ve been meaning to sort for weeks: we make home repairs feel less like unfamiliar territory.' },
      { type: 'link-line', text: 'Get to know us in a couple of minutes.', label: 'Read the Hobwell brochure', href: link('/about#brochure') },
    ],
    reason: 'You’re getting this because you created a Hobwell account. If that wasn’t you, ignore this email and nothing will be confirmed.',
    siteUrl: link('/'),
  })
}

/** Sent to the person a homeowner invited as a family helper. */
export function helperInviteEmail(owner: { name: string; email: string }, acceptUrl: string, link: (path: string) => string): RenderedEmail {
  const who = owner.name.trim() || owner.email
  return layout({
    subject: `${who} would like your help with jobs at home`,
    preheader: `${who} invited you to follow their home jobs on Hobwell.`,
    eyebrow: 'Family helper',
    heading: 'A second pair of eyes.',
    greeting: 'Hello,',
    blocks: [
      { type: 'p', text: `${who} (${owner.email}) has invited you to be their family helper on Hobwell. You’ll be able to see their jobs, the quotes they get and who they choose, so you can talk things through with them, even from far away.` },
      { type: 'p', text: 'You can only look: choosing quotes and making changes stays with them. Either of you can end it at any time.' },
      { type: 'button', label: 'Accept the invitation', href: acceptUrl },
      { type: 'fallback-link', href: acceptUrl },
      { type: 'note', text: 'Sign in or create a free account with this email address to accept. The invitation works for 14 days.' },
      { type: 'link-line', text: 'Someone at the door offering urgent work?', label: 'Check a business in seconds', href: link('/check') },
    ],
    reason: `You’re getting this because ${owner.email} entered this address. If you don’t know them, ignore this email and nothing will happen.`,
    siteUrl: link('/'),
  })
}

/** Sent to the homeowner when their family helper accepts. */
export function helperAcceptedEmail(owner: { name: string }, helperEmail: string, link: (path: string) => string): RenderedEmail {
  return layout({
    subject: `${helperEmail} is now your family helper`,
    preheader: 'They can now see your jobs and quotes. You can remove them at any time.',
    eyebrow: 'Family helper',
    heading: 'Your helper is set up.',
    greeting: `Hi ${firstName(owner.name)},`,
    blocks: [
      { type: 'p', text: `${helperEmail} accepted your invitation. They can now see your jobs, your quotes and the business you choose. They can’t choose, change or cancel anything.` },
      { type: 'link-line', text: 'Changed your mind? Remove them from your account.', label: 'Go to your account', href: link('/account#helpers') },
    ],
    reason: 'You’re getting this because you invited a family helper on Hobwell. If that wasn’t you, remove them from your account and change your password.',
    siteUrl: link('/'),
  })
}

/** The weekly growth advisor for staff (lib/growth-advisor.ts): three changes worth making, each with its evidence. */
export function staffGrowthAdviceEmail(
  advice: { summary: string; actions: { title: string; why: string; evidence: string; steps: string[]; page: string | null }[] },
  week: { from: string; to: string },
  link: (path: string) => string,
): RenderedEmail {
  return layout({
    subject: `This week’s three changes for Hobwell (${week.from} to ${week.to})`,
    preheader: advice.actions.map(a => a.title).join(' · ').slice(0, 140),
    eyebrow: 'Growth advisor',
    heading: 'Three changes worth making.',
    greeting: 'Hi team,',
    blocks: [
      { type: 'p', text: advice.summary },
      {
        type: 'list',
        items: advice.actions.map((a, i) => ({
          title: `${i + 1}. ${a.title}`,
          text: `${a.why} Evidence: ${a.evidence} Steps: ${a.steps.join(' ')}`,
          href: link(a.page && a.page.startsWith('/') ? a.page : '/admin'),
          cta: a.page && a.page.startsWith('/') ? `Open ${a.page}` : 'Open the dashboard',
        })),
      },
      { type: 'note', text: 'Written by AI from totals only: no one’s personal details are used. Check the evidence before acting on it.' },
    ],
    reason: 'You’re getting this because you’re on the Hobwell team.',
    siteUrl: link('/'),
  })
}

/** Double opt-in for weekly doorstep warnings for one postcode district (lib/doorstep.ts). */
export function doorstepAlertConfirmEmail(district: string, confirmUrl: string, link: (path: string) => string): RenderedEmail {
  return layout({
    subject: `Confirm doorstep warnings for ${district}`,
    preheader: `One tap to get an email when people in ${district} report pushy doorstep callers.`,
    eyebrow: 'Doorstep warnings',
    heading: 'One tap to turn them on.',
    greeting: 'Hi there,',
    blocks: [
      { type: 'p', text: `Someone, hopefully you, asked Hobwell to email this address when people in ${district} report pushy or suspicious doorstep callers. We send at most one email a week, and only when there’s something to say.` },
      { type: 'button', label: 'Turn on warnings', href: confirmUrl },
      { type: 'fallback-link', href: confirmUrl },
      { type: 'note', text: 'If you didn’t ask for this, ignore this email and nothing will be sent. The link works for 7 days.' },
    ],
    reason: 'You’re getting this because this address was entered on hobwell.co.uk/doorstep.',
    siteUrl: link('/'),
  })
}

/** The weekly doorstep warning for one district. */
export function doorstepWarningEmail(district: string, warnings: string[], link: (path: string) => string, unsubscribePath: string): RenderedEmail {
  return layout({
    subject: `Doorstep warning for ${district}`,
    preheader: warnings[0] ?? `Doorstep reports in ${district}.`,
    eyebrow: 'Doorstep warnings',
    heading: `Reports near you in ${district}.`,
    greeting: 'Hi there,',
    blocks: [
      ...warnings.map(text => ({ type: 'note' as const, text })),
      { type: 'p', text: 'If someone calls: don’t agree to anything on the day, never pay cash upfront, and check any business before you pay it. If you sign at your door you usually have 14 days to cancel. Call 999 if you feel unsafe.' },
      { type: 'button', label: 'Check a business', href: link('/check') },
      { type: 'link-line', text: 'Had a caller yourself?', label: 'Report it in seconds', href: link('/doorstep') },
      { type: 'link-line', text: 'Don’t want these any more?', label: 'Stop these emails', href: link(unsubscribePath) },
    ],
    reason: `You’re getting this because you asked for doorstep warnings for ${district}. Reports are anonymous and never name a business.`,
    siteUrl: link('/'),
  })
}

/** Sent when someone asks for a fresh confirmation link. */
export function confirmEmail(user: { name: string }, confirmUrl: string, link: (path: string) => string): RenderedEmail {
  return layout({
    subject: 'Confirm your email for Hobwell',
    preheader: 'One tap to confirm your email. The link works for 24 hours.',
    eyebrow: 'Confirm your email',
    heading: 'Is this your email?',
    greeting: `Hi ${firstName(user.name)},`,
    blocks: [
      { type: 'p', text: 'Tap the button to confirm this email address for your Hobwell account. The link works for 24 hours.' },
      { type: 'button', label: 'Confirm my email', href: confirmUrl },
      { type: 'fallback-link', href: confirmUrl },
      { type: 'note', text: 'Didn’t ask for this? You can ignore this email. Nothing will change.' },
    ],
    reason: 'You’re getting this because someone asked to confirm this address for a Hobwell account.',
    siteUrl: link('/'),
  })
}

export function resetPasswordEmail(user: { name: string }, url: string, link: (path: string) => string): RenderedEmail {
  return layout({
    subject: 'Reset your Hobwell password',
    preheader: 'Choose a new password. The link works for an hour.',
    eyebrow: 'Password reset',
    heading: 'Choose a new password.',
    greeting: `Hi ${firstName(user.name)},`,
    blocks: [
      { type: 'p', text: 'Someone asked to reset the password for your Hobwell account. If it was you, choose a new one below. The link works once, for an hour.' },
      { type: 'button', label: 'Choose a new password', href: url },
      { type: 'fallback-link', href: url },
      { type: 'note', text: 'Didn’t ask for this? You can ignore this email. Your password won’t change.' },
    ],
    reason: 'You’re getting this because a password reset was requested for your account.',
    siteUrl: link('/'),
  })
}

export function passwordChangedEmail(user: { name: string }, link: (path: string) => string): RenderedEmail {
  return layout({
    subject: 'Your Hobwell password was changed',
    preheader: 'You’ve been signed out on your other devices.',
    eyebrow: 'Account security',
    heading: 'Your password was changed.',
    greeting: `Hi ${firstName(user.name)},`,
    blocks: [
      { type: 'p', text: 'The password for your Hobwell account has just been changed, and you’ve been signed out on every other device.' },
      { type: 'button', label: 'Sign in', href: link('/sign-in') },
      { type: 'note', text: 'Wasn’t you? Reply to this email straight away and we’ll help you secure your account.' },
    ],
    reason: 'You’re getting this because your account’s password changed.',
    siteUrl: link('/'),
  })
}

/** To a tradesperson: a new brief matched their trade, area and credentials. No customer details. */
export function newJobEmail(person: { name: string }, job: { title: string; area: string }, link: (path: string) => string): RenderedEmail {
  return layout({
    subject: `New job near you: ${job.title}`,
    preheader: `A checked brief in ${job.area}, matched to your trade.`,
    eyebrow: 'New job',
    heading: job.title,
    greeting: `Hi ${firstName(person.name)},`,
    blocks: [
      { type: 'p', text: `A customer in ${job.area} has a job that matches your trade and credentials. It’s been sent to no more than three professionals.` },
      { type: 'button', label: 'See the brief and quote', href: link('/trade#jobs') },
      { type: 'note', text: 'The customer’s contact details are shared when they choose your quote, and that’s when the match fee is charged.' },
    ],
    reason: 'You’re getting this because you take jobs through Hobwell.',
    siteUrl: link('/'),
  })
}

/** To the customer: who they chose and how to reach them. */
export function chosenCustomerEmail(
  person: { name: string },
  job: { title: string; businessName: string; phone: string; email: string; pence?: number | null; when?: string | null; checks?: string[] },
  link: (path: string) => string,
): RenderedEmail {
  const price = job.pence ? `£${(job.pence / 100).toLocaleString('en-GB', { minimumFractionDigits: job.pence % 100 ? 2 : 0 })}` : null
  const agreed = [
    price ? `Price: ${price}, as quoted. The quote on your jobs page is your written record of what’s included.` : null,
    job.when ? `When: ${job.when}` : null,
    job.checks?.length ? `Checked by Hobwell: ${job.checks.join(', ')}` : null,
    'Paying: a small deposit, or paying for materials up front, is normal. Don’t pay most of the price before the work is done.',
    'Changes: if the price needs to change, agree the new price in writing before the extra work starts.',
  ].filter(Boolean) as string[]
  return layout({
    subject: `You chose ${job.businessName}: here are their details`,
    preheader: 'Their phone number and email, and what you agreed.',
    eyebrow: 'You’ve chosen',
    heading: job.businessName,
    greeting: `Hi ${firstName(person.name)},`,
    blocks: [
      { type: 'p', text: `You chose ${job.businessName} for “${job.title}”. They have your details too and should be in touch soon.` },
      { type: 'note', text: `Phone: ${job.phone || 'shared on your jobs page'}\nEmail: ${job.email}` },
      { type: 'p', text: 'What you agreed:' },
      ...agreed.map(text => ({ type: 'note' as const, text })),
      { type: 'button', label: 'See your job', href: link('/jobs') },
      { type: 'p', text: 'Your jobs page has this job step by step: in touch, start day, work started, finished. One tap at each step keeps a dated record, and helps us keep things fair.' },
    ],
    reason: 'You’re getting this because you chose a quote on Hobwell.',
    siteUrl: link('/'),
  })
}

/** To the tradesperson: they were chosen, with the customer's details. */
export function chosenTradeEmail(
  person: { name: string },
  job: { title: string; customerName: string; phone: string; email: string; address: string },
  link: (path: string) => string,
): RenderedEmail {
  return layout({
    subject: `You’ve been chosen: ${job.title}`,
    preheader: `${firstName(job.customerName)} chose your quote. Their details are inside.`,
    eyebrow: 'You’ve been chosen',
    heading: 'The job is yours to arrange.',
    greeting: `Hi ${firstName(person.name)},`,
    blocks: [
      { type: 'p', text: `${job.customerName} chose your quote for “${job.title}”. Please get in touch with them today.` },
      { type: 'note', text: `Phone: ${job.phone}\nEmail: ${job.email}\nWhere: ${job.address}` },
      { type: 'button', label: 'Open the job', href: link('/trade#jobs') },
      { type: 'p', text: 'If they don’t reply within 7 days, you can ask for your match fee back from your dashboard.' },
    ],
    reason: 'You’re getting this because a customer chose your quote on Hobwell.',
    siteUrl: link('/'),
  })
}

/**
 * To a tradesperson who signed up but stopped partway: exactly what's left before local jobs can reach them, or,
 * once checked, the one switch that puts them in front of customers and AI assistants. At most two are ever sent.
 */
export function setupNudgeEmail(person: { name: string }, business: { name: string }, todo: { title: string; text: string; href: string; cta: string }[], onlyListing: boolean, link: (path: string) => string): RenderedEmail {
  if (onlyListing) {
    return layout({
      subject: `${business.name} is checked, but customers can’t find you yet`,
      preheader: 'One switch puts your checked record, badge and live check in front of customers.',
      eyebrow: 'One step left',
      heading: 'Switch on your public record.',
      greeting: `Hi ${firstName(person.name)},`,
      blocks: [
        { type: 'p', text: `Your checks are done, but ${business.name} isn’t listed yet. Turning on your public record gives you the badge for your website and quotes. It also lets homeowners, letting agents and AI assistants find you and run a live, signed check before they pay you.` },
        { type: 'p', text: 'It shows your checks, but never your phone, email or address, and you can turn it off at any time.' },
        { type: 'button', label: 'Turn on my record', href: link('/trade#your-data') },
      ],
      reason: 'You’re getting this because you signed up as a business on Hobwell. We send at most two of these.',
      siteUrl: link('/'),
    })
  }
  return layout({
    subject: `${todo.length === 1 ? 'One thing' : `${todo.length} things`} left before jobs can reach ${business.name}`,
    preheader: 'Local jobs only go to businesses that have finished setting up. Here’s what’s left.',
    eyebrow: 'Finish setting up',
    heading: 'Almost there.',
    greeting: `Hi ${firstName(person.name)},`,
    blocks: [
      { type: 'p', text: `Local jobs only go to businesses that have finished setting up, so ${business.name} can’t be matched yet. Here’s what’s left:` },
      { type: 'list', items: todo },
      { type: 'p', text: 'Each one takes a minute or two. We check ID and insurance against the official sources, usually within a working day.' },
      { type: 'button', label: 'Finish setting up', href: link('/trade#ready') },
    ],
    reason: 'You’re getting this because you signed up as a business on Hobwell. We send at most two of these.',
    siteUrl: link('/'),
  })
}

const BANK_SAFETY = 'Add your business account once: sort code, account number and the name on it. We check it against a bank letter or statement. Hobwell never stores the full account number, never shows it to anyone, and never moves money.'

/** To a business, when a homeowner tried to check its bank details before paying and it hasn't added any (lib/bank-nudges.ts). */
export function bankAttemptEmail(person: { name: string }, business: { name: string }, link: (path: string) => string): RenderedEmail {
  return layout({
    subject: 'A customer tried to check your bank details before paying you',
    preheader: 'Hobwell couldn’t confirm them, because you haven’t added any yet.',
    eyebrow: 'Before they pay',
    heading: 'Someone wanted to check before paying.',
    greeting: `Hi ${firstName(person.name)},`,
    blocks: [
      { type: 'p', text: `Someone looking at ${business.name}’s Hobwell record just tried to check the bank details on your quote or invoice. You haven’t added any yet, so Hobwell couldn’t confirm them and told them to phone you first. That usually means they’re about to pay you.` },
      { type: 'p', text: `${BANK_SAFETY} After that, anyone who checks gets a clear match and a signed receipt to keep, so they can pay you without the worry.` },
      { type: 'button', label: 'Add bank details', href: link('/trade#bank-details') },
    ],
    reason: 'You’re getting this because a customer tried to check your bank details on Hobwell. We send at most one a week.',
    siteUrl: link('/'),
  })
}

/** To a listed, checked business without bank details: a one-off invite (lib/bank-nudges.ts). */
export function bankInviteEmail(person: { name: string }, business: { name: string }, link: (path: string) => string): RenderedEmail {
  return layout({
    subject: 'Let customers check your bank details before they pay',
    preheader: 'They get a clear match and a signed receipt, so paying your deposit feels safe.',
    eyebrow: 'Getting paid',
    heading: 'Make paying you feel safe.',
    greeting: `Hi ${firstName(person.name)},`,
    blocks: [
      { type: 'p', text: `Fake invoices that swap the bank details are one of the commonest ways homeowners lose a deposit, so more of them check before they pay. Add your business account to Hobwell and anyone paying ${business.name} can confirm the details match on your record, and get a signed receipt saying so.` },
      { type: 'p', text: BANK_SAFETY },
      { type: 'button', label: 'Add bank details', href: link('/trade#bank-details') },
    ],
    reason: 'You’re getting this because your business is listed on Hobwell. We send this once.',
    siteUrl: link('/'),
  })
}

/** To the tradesperson, once their ID and insurance are both verified: they now receive jobs, and here's their badge. */
export function tradeCheckedEmail(person: { name: string }, business: { name: string }, link: (path: string) => string): RenderedEmail {
  return layout({
    subject: 'You’re checked on Hobwell: your badge is ready',
    preheader: 'Your ID and insurance are verified. Add your badge to your quotes and website so customers see it.',
    eyebrow: 'Checks complete',
    heading: 'You’re checked.',
    greeting: `Hi ${firstName(person.name)},`,
    blocks: [
      { type: 'p', text: `We’ve verified your ID and insurance, so ${business.name} can now receive local jobs that match your trade and postcodes. We’ll email you as soon as one comes in.` },
      { type: 'p', text: 'Customers comparing quotes pick the one they trust. A “Checked on Hobwell” badge shows them you’ve been checked before they’ve even called. Turn on your public record in your dashboard to get it, then use it where customers see it:' },
      { type: 'note', text: 'On your website: paste one line of code from your dashboard. Tapping the badge runs a live check of your company and checks, signed by Hobwell, so customers can see for themselves before they pay you.' },
      { type: 'note', text: 'On your quotes and invoices: download the badge and QR code as images and add them as a logo in Xero, QuickBooks, Tradify or your Word template.' },
      { type: 'note', text: 'In your email signature, so every email you send shows it.' },
      { type: 'note', text: 'On your van and signs: the QR code comes as a print-quality file for your sign-writer. Scanning it opens your own record, so customers can check you on the spot.' },
      { type: 'p', text: 'Your record shows your checks, but never your phone, email or address.' },
      { type: 'button', label: 'Get your badge', href: link('/trade#record') },
      { type: 'note', text: 'It takes two minutes. If whoever looks after your website isn’t sure what to do, forward them this email: they just paste the code from your dashboard where they want the badge to appear.' },
    ],
    reason: 'You’re getting this because your checks on Hobwell were completed.',
    siteUrl: link('/'),
  })
}

/** To the tradesperson: their bank wants them to approve a match fee before the customer's details can be shared. */
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

export function jobAlertConfirmEmail(alert: { service: string; districts: string[] }, confirmUrl: string, link: (path: string) => string): RenderedEmail {
  return layout({
    subject: 'Confirm your Hobwell job alerts',
    preheader: `${alert.service} jobs in ${alert.districts.join(', ')}.`,
    eyebrow: 'Job alerts',
    heading: 'One click to switch them on.',
    greeting: 'Hi there,',
    blocks: [
      { type: 'p', text: `Someone, hopefully you, asked for an email when homeowners in ${alert.districts.join(', ')} post a ${alert.service.toLowerCase()} job that no checked professional is free to take.` },
      { type: 'button', label: 'Confirm job alerts', href: confirmUrl },
      { type: 'fallback-link', href: confirmUrl },
      { type: 'note', text: 'At most one email a day, only when there’s a new job. If you didn’t ask for this, ignore this email and nothing will be sent. The link works for 7 days.' },
    ],
    reason: 'You’re getting this because this address was entered on hobwell.co.uk/jobs-waiting.',
    siteUrl: link('/'),
  })
}

const dayLong = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/London' })

export function signoffConfirmEmail(job: { businessName: string; title: string; completedOn: string | null; purpose: 'lock' | 'sign-off' }, url: string, link: (path: string) => string): RenderedEmail {
  const lock = job.purpose === 'lock'
  return layout({
    subject: lock ? `Lock the scope and price for “${job.title}” with ${job.businessName}` : `Sign off “${job.title}” by ${job.businessName}`,
    preheader: lock ? 'Fix what’s been agreed before work starts. It can’t be changed afterwards.' : `Finished on ${dayLong(job.completedOn ?? '')}. One tap for your record of the work and its warranty.`,
    eyebrow: lock ? 'Scope lock' : 'Work sign-off',
    heading: lock ? 'Lock what’s been agreed.' : 'Happy with the work?',
    greeting: 'Hi there,',
    blocks: [
      lock
        ? { type: 'p', text: `Someone, hopefully you, asked to lock the scope, price, dates and warranty that ${job.businessName} set out for “${job.title}”. Once locked, it can’t be changed, and you’ll sign it off when the work is finished.` }
        : { type: 'p', text: `Someone, hopefully you, asked to sign off “${job.title}”, which ${job.businessName} finished on ${dayLong(job.completedOn ?? '')}. Only sign off if the work is finished.` },
      { type: 'button', label: lock ? 'Read and lock the scope' : 'Read and sign off', href: url },
      { type: 'fallback-link', href: url },
      { type: 'note', text: 'Keep this email: the same link opens your record later. If you didn’t ask for this, ignore it and nothing will be recorded. The link works for 14 days.' },
    ],
    reason: 'You’re getting this because this address was entered on a Hobwell work record.',
    siteUrl: link('/'),
  })
}

export function signoffLockedEmail(person: { name: string }, job: { title: string }, link: (path: string) => string): RenderedEmail {
  return layout({
    subject: `Your customer locked the scope for “${job.title}”`,
    preheader: 'The scope, price, dates and warranty are now fixed.',
    eyebrow: 'Scope lock',
    heading: 'Scope locked.',
    greeting: `Hi ${firstName(person.name)},`,
    blocks: [
      { type: 'p', text: `Your customer locked the scope, price, dates and warranty for “${job.title}” from their own inbox. When the work is done, mark it finished on your dashboard and they’ll be asked to sign it off.` },
      { type: 'button', label: 'Go to your work records', href: link('/trade#signoffs') },
    ],
    reason: 'You’re getting this because you created a work record on Hobwell.',
    siteUrl: link('/'),
  })
}

export function signoffFinishedEmail(job: { businessName: string; title: string }, url: string, link: (path: string) => string): RenderedEmail {
  return layout({
    subject: `${job.businessName} has finished “${job.title}”`,
    preheader: 'Was it done as agreed? Sign it off for your record.',
    eyebrow: 'Work sign-off',
    heading: 'Was it done as agreed?',
    greeting: 'Hi there,',
    blocks: [
      { type: 'p', text: `${job.businessName} has marked “${job.title}” as finished. You locked the scope, so you can now sign it off: two quick questions about the price and the work, and your record is complete.` },
      { type: 'button', label: 'Sign off the work', href: url },
      { type: 'fallback-link', href: url },
      { type: 'note', text: 'Not finished, or not right? Don’t sign off yet; tell the business first. The link works for 14 days.' },
    ],
    reason: 'You’re getting this because you locked this job’s scope on Hobwell.',
    siteUrl: link('/'),
  })
}

export function signoffReplyEmail(job: { businessName: string; title: string; reply: string; first: boolean }, url: string, link: (path: string) => string): RenderedEmail {
  return layout({
    subject: `${job.businessName} ${job.first ? 'replied to' : 'updated its reply to'} your published record`,
    preheader: job.reply.slice(0, 120),
    eyebrow: 'Work record',
    heading: job.first ? 'The business replied.' : 'The business updated its reply.',
    greeting: 'Hi there,',
    blocks: [
      { type: 'p', text: `You published an anonymised record of “${job.title}”. ${job.businessName} has posted this public reply beside it:` },
      { type: 'note', text: `“${job.reply}”` },
      { type: 'p', text: 'You can stop publishing your record at any time from the link below. If the reply includes anything that identifies you, email hello@hobwell.co.uk and we’ll remove it.' },
      { type: 'button', label: 'See your record', href: url },
    ],
    reason: 'You’re getting this because you published a work record on Hobwell.',
    siteUrl: link('/'),
  })
}

export function signoffSignedEmail(person: { name: string }, job: { title: string; promiseKept: boolean }, link: (path: string) => string): RenderedEmail {
  return layout({
    subject: job.promiseKept ? `Your customer signed off “${job.title}”` : `Your customer signed off “${job.title}”, but says it wasn’t as agreed`,
    preheader: job.promiseKept ? 'Promise kept. It counts on your public Hobwell record.' : 'See their answers and any private feedback on your dashboard.',
    eyebrow: 'Work sign-off',
    heading: job.promiseKept ? 'Signed off: promise kept.' : 'Signed off, with a concern.',
    greeting: `Hi ${firstName(person.name)},`,
    blocks: [
      job.promiseKept
        ? { type: 'p', text: `Your customer signed off “${job.title}” as done as agreed. Once your ID and insurance are checked and your record is public, it counts on your track record.` }
        : { type: 'p', text: `Your customer signed off “${job.title}” but said it wasn’t done as agreed. It doesn’t count on your track record. Their answers and any private feedback are on your dashboard; it’s worth getting in touch.` },
      { type: 'button', label: 'Go to your work records', href: link('/trade#signoffs') },
    ],
    reason: 'You’re getting this because you created a work record on Hobwell.',
    siteUrl: link('/'),
  })
}

export function signoffProblemEmail(person: { name: string }, job: { title: string; note: string; customerEmail: string }, link: (path: string) => string): RenderedEmail {
  return layout({
    subject: `A customer has reported a problem with “${job.title}”`,
    preheader: job.note.slice(0, 120),
    eyebrow: 'Warranty',
    heading: 'A problem to put right.',
    greeting: `Hi ${firstName(person.name)},`,
    blocks: [
      { type: 'p', text: `The customer who signed off “${job.title}” has reported a problem under its warranty:` },
      { type: 'note', text: `“${job.note}”` },
      { type: 'p', text: `Get in touch with them at ${job.customerEmail} to arrange putting it right, then mark it as put right on your dashboard. Their record shows both dates.` },
      { type: 'button', label: 'Go to your work records', href: link('/trade#signoffs') },
    ],
    reason: 'You’re getting this because a customer reported a problem on your Hobwell work record.',
    siteUrl: link('/'),
  })
}

export function signoffPutRightEmail(job: { businessName: string; title: string }, url: string, link: (path: string) => string): RenderedEmail {
  return layout({
    subject: `${job.businessName} says the problem with “${job.title}” is put right`,
    preheader: 'Your record shows when it was reported and when it was put right.',
    eyebrow: 'Warranty',
    heading: 'Marked as put right.',
    greeting: 'Hi there,',
    blocks: [
      { type: 'p', text: `${job.businessName} has marked the problem you reported with “${job.title}” as put right. Your record now shows both dates.` },
      { type: 'p', text: 'If it isn’t fixed, you can report it again from your record while the warranty lasts.' },
      { type: 'button', label: 'See your record', href: url },
    ],
    reason: 'You’re getting this because you signed off this job on Hobwell.',
    siteUrl: link('/'),
  })
}

export function agreementConfirmEmail(
  a: { role: 'customer' | 'business'; customerName: string; businessName: string; scope: string; pricePence: number },
  confirmUrl: string,
  recordUrl: string,
  link: (path: string) => string,
): RenderedEmail {
  const price = `£${(a.pricePence / 100).toLocaleString('en-GB', { minimumFractionDigits: a.pricePence % 100 ? 2 : 0, maximumFractionDigits: 2 })}`
  const scope = a.scope.length > 160 ? `${a.scope.slice(0, 157).trimEnd()}…` : a.scope
  const you = a.role === 'customer' ? `the customer, ${a.customerName}` : `the business, ${a.businessName}`
  return layout({
    subject: `Confirm the work agreement between ${a.customerName} and ${a.businessName}`,
    preheader: `${price}: ${scope}`,
    eyebrow: 'Home work agreement',
    heading: 'Confirm you agree.',
    greeting: 'Hi there,',
    blocks: [
      { type: 'p', text: `Someone, hopefully you, asked to confirm a work agreement on Hobwell as ${you}. The job: “${scope}”, for ${price}.` },
      { type: 'p', text: 'Please read the full record before you confirm. Once you do, the record shows that you agreed and when, and it can’t be changed.' },
      { type: 'button', label: 'Read and confirm', href: confirmUrl },
      { type: 'fallback-link', href: confirmUrl },
      { type: 'link-line', text: 'Just want to read it first?', label: 'Open the record', href: recordUrl },
      { type: 'note', text: 'If you didn’t ask for this, ignore this email and nothing will be recorded for you.' },
    ],
    reason: 'You’re getting this because this address was entered on a Hobwell work agreement.',
    siteUrl: link('/'),
  })
}

const stageGbp = (pence: number) => `£${(pence / 100).toLocaleString('en-GB', { minimumFractionDigits: pence % 100 ? 2 : 0, maximumFractionDigits: 2 })}`

export function agreementStageLinkEmail(a: { role: 'customer' | 'business'; customerName: string; businessName: string }, url: string, link: (path: string) => string): RenderedEmail {
  const what = a.role === 'business' ? 'mark a stage as ready to be paid' : 'mark a stage as paid'
  return layout({
    subject: `Your link to update the job with ${a.role === 'business' ? a.customerName : a.businessName}`,
    preheader: `Use it to ${what}.`,
    eyebrow: 'Home work agreement',
    heading: 'Update a payment stage.',
    greeting: 'Hi there,',
    blocks: [
      { type: 'p', text: `Here’s your link to ${what} on the work agreement between ${a.customerName} and ${a.businessName}. It works for 14 days.` },
      { type: 'button', label: 'Open the agreement', href: url },
      { type: 'fallback-link', href: url },
      { type: 'note', text: 'If you didn’t ask for this, ignore this email. Nothing changes unless you press a button on the agreement.' },
    ],
    reason: 'You’re getting this because you confirmed a Hobwell work agreement with this address.',
    siteUrl: link('/'),
  })
}

export function agreementStageEmail(
  a: { role: 'customer' | 'business'; customerName: string; businessName: string; stage: { label: string; pence: number }; number: number; of: number },
  recordUrl: string,
  link: (path: string) => string,
): RenderedEmail {
  const stage = `stage ${a.number} of ${a.of}, “${a.stage.label}” (${stageGbp(a.stage.pence)})`
  const ready = a.role === 'business'
  return layout({
    subject: ready ? `${a.businessName}: ${a.stage.label} is ready to be paid` : `${a.customerName} marked ${a.stage.label} as paid`,
    preheader: ready ? `${stageGbp(a.stage.pence)}, from your work agreement.` : `${stageGbp(a.stage.pence)}. Check it has arrived.`,
    eyebrow: 'Home work agreement',
    heading: ready ? 'A stage is ready to be paid.' : 'A stage is marked as paid.',
    greeting: 'Hi there,',
    blocks: ready
      ? [
          { type: 'p', text: `${a.businessName} says ${stage} of your agreed job is done and ready to be paid.` },
          { type: 'p', text: 'Check the work for this stage is done as agreed before you pay. Pay only to the bank details on your quote, and if they’ve changed, call the business on a number you already trust first.' },
          { type: 'button', label: 'See the agreement', href: recordUrl },
        ]
      : [
          { type: 'p', text: `${a.customerName} says they’ve paid ${stage} of your agreed job.` },
          { type: 'p', text: 'It’s worth checking the money has arrived. If it hasn’t after a few days, reply to the customer in writing.' },
          { type: 'button', label: 'See the agreement', href: recordUrl },
        ],
    reason: 'You’re getting this because you confirmed a Hobwell work agreement with this address.',
    siteUrl: link('/'),
  })
}

export function companyAlertConfirmEmail(company: { name: string; number: string; reason: string | null }, confirmUrl: string, link: (path: string) => string): RenderedEmail {
  return layout({
    subject: `Confirm your alert for ${company.name}`,
    preheader: `An email if Companies House changes anything important about company ${company.number}.`,
    eyebrow: 'Company status alert',
    heading: 'One click to start watching.',
    greeting: 'Hi there,',
    blocks: [
      { type: 'p', text: `Someone, hopefully you, asked Hobwell to watch ${company.name} (company ${company.number}) and email this address if the Companies House register changes: insolvency, a strike-off proposal, dissolution or overdue accounts.` },
      ...(company.reason ? [{ type: 'note' as const, text: `Right now, the register shows that it ${company.reason}.` }] : []),
      { type: 'button', label: 'Confirm alert', href: confirmUrl },
      { type: 'fallback-link', href: confirmUrl },
      { type: 'note', text: 'We only email when something changes. If you didn’t ask for this, ignore this email and nothing will be sent. The link works for 7 days.' },
    ],
    reason: 'You’re getting this because this address was entered on hobwell.co.uk/tools/company-watch.',
    siteUrl: link('/'),
  })
}

export function companyAlertChangeEmail(alert: { name: string; number: string; changes: string[]; serious: boolean }, link: (path: string) => string, unsubscribePath: string): RenderedEmail {
  return layout({
    subject: `${alert.serious ? 'Important: ' : ''}${alert.name} has changed at Companies House`,
    preheader: alert.changes[0],
    eyebrow: 'Company status alert',
    heading: alert.serious ? 'Something important has changed.' : 'An update on a company you watch.',
    greeting: 'Hi there,',
    blocks: [
      { type: 'p', text: `The Companies House register has changed for ${alert.name} (company ${alert.number}):` },
      ...alert.changes.map(text => ({ type: 'p' as const, text: `• ${text}` })),
      ...(alert.serious
        ? [{ type: 'note' as const, text: 'If they hold money of yours, such as a deposit, think about asking for it back in writing now, and keep copies of your quote, invoices and messages. Citizens Advice can help with what to do next.' }]
        : []),
      { type: 'button', label: 'See the full company check', href: link(`/check/${encodeURIComponent(alert.number)}`) },
      { type: 'link-line', text: 'Don’t want these any more?', label: 'Stop watching this company', href: link(unsubscribePath) },
    ],
    reason: 'You’re getting this because you asked Hobwell to watch this company.',
    siteUrl: link('/'),
  })
}

export function jobAlertEmail(alert: { service: string; counts: { outward: string; count: number }[] }, link: (path: string) => string, unsubscribePath: string): RenderedEmail {
  const total = alert.counts.reduce((sum, c) => sum + c.count, 0)
  const where = alert.counts.map(c => `${c.outward} (${c.count})`).join(', ')
  return layout({
    subject: `${plural(total, 'homeowner', 'homeowners')} near you ${total === 1 ? 'needs' : 'need'} ${alert.service.toLowerCase()} help`,
    preheader: `New ${alert.service.toLowerCase()} jobs in ${where}, with no checked professional free.`,
    eyebrow: 'Jobs waiting',
    heading: `${plural(total, 'new job', 'new jobs')} near you.`,
    greeting: 'Hi there,',
    blocks: [
      { type: 'p', text: `Homeowners posted ${plural(total, `a ${alert.service.toLowerCase()} job`, `${alert.service.toLowerCase()} jobs`)} in ${where}, and no checked professional on Hobwell is free to take ${total === 1 ? 'it' : 'them'} yet.` },
      { type: 'p', text: 'Join free to be sent jobs like these. No sign-up or monthly fee: you only pay a fixed fee when a customer chooses your quote, refunded if they never reply. Jobs go out once your ID and insurance are checked.' },
      { type: 'button', label: 'Join Hobwell free', href: link('/business') },
      { type: 'note', text: `Don’t want these emails? Unsubscribe in one click: ${link(unsubscribePath)}` },
    ],
    reason: 'You’re getting this because you asked for Hobwell job alerts and confirmed your email.',
    siteUrl: link('/'),
  })
}

export function staffDemandEmail(demand: { service: string; outward: string; count: number; oldest: Date }[], link: (path: string) => string): RenderedEmail {
  const total = demand.reduce((sum, d) => sum + d.count, 0)
  const days = (d: Date) => Math.max(0, Math.floor((Date.now() - d.getTime()) / 86_400_000))
  return layout({
    subject: `${plural(total, 'job is', 'jobs are')} waiting for a professional`,
    preheader: demand.slice(0, 3).map(d => `${d.service} in ${d.outward}`).join(', '),
    eyebrow: 'For the Hobwell team',
    heading: 'Where to recruit today.',
    greeting: 'Morning,',
    blocks: [
      { type: 'p', text: 'These briefs from the last two weeks have no checked professional free. Each one is retried daily, so anyone you sign up and check today gets them straight away.' },
      { type: 'list', items: demand.map(d => ({ title: `${d.service} · ${d.outward}`, text: `${plural(d.count, 'job', 'jobs')}, oldest ${days(d.oldest) === 0 ? 'today' : `${plural(days(d.oldest), 'day', 'days')} ago`}.`, href: link('/admin'), cta: 'Open admin' })) },
      { type: 'link-line', text: 'The same counts are public, to share with tradespeople:', label: 'hobwell.co.uk/jobs-waiting', href: link('/jobs-waiting') },
    ],
    reason: 'You’re getting this because your address is in HOBWELL_STAFF_EMAILS.',
    siteUrl: link('/'),
  })
}

export function staffNewTradesEmail(
  companies: { number: string; name: string; trade: string; town: string; district: string; registered: string }[],
  link: (path: string) => string,
  unsentPostcards: number | null = null,
): RenderedEmail {
  const postcards = unsentPostcards
    ? [
        { type: 'note' as const, text: `${plural(unsentPostcards, 'company hasn’t', 'companies haven’t')} been sent a postcard yet. Download the cards in admin, print them one-sided on card at 100%, and post them this week while the companies are brand new.` },
        { type: 'button' as const, label: 'Print this week’s postcards', href: link('/admin#postcards-admin') },
      ]
    : []
  const towns = [...new Set(companies.map(c => c.town))]
  return layout({
    subject: `${plural(companies.length, 'new trade company', 'new trade companies')} near you this week`,
    preheader: towns.slice(0, 4).join(', '),
    eyebrow: 'For the Hobwell team',
    heading: 'Just started, and looking for customers.',
    greeting: 'Morning,',
    blocks: [
      ...postcards,
      { type: 'p', text: 'These trade companies were registered on Companies House in the past week, in the areas Hobwell covers. A brand-new business has no customers or reviews yet, so it’s the likeliest to say yes. Each already has a Hobwell page: send it to them and invite them to claim it, so customers can see their ID and insurance are checked.' },
      { type: 'list', items: companies.slice(0, 60).map(c => ({ title: `${c.name} · ${c.town} (${c.district})`, text: `${c.trade}. Registered ${reminderDay(c.registered)}.`, href: link(`/check/${c.number}`), cta: 'Their Hobwell page' })) },
      ...(companies.length > 60 ? [{ type: 'p' as const, text: `And ${companies.length - 60} more. The full list is on Companies House’s advanced search.` }] : []),
    ],
    reason: 'You’re getting this because your address is in HOBWELL_STAFF_EMAILS.',
    siteUrl: link('/'),
  })
}

const reminderDay = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
// Where each reminder sends people to book. EPC assessors aren't a Hobwell service, so that goes to the official register.
const REMINDER_ACTION: Record<string, { label: string; path?: string; href?: string }> = {
  gas: { label: 'Get quotes for a gas safety check', path: '/brief?start=gas-safety-check' },
  eicr: { label: 'Get quotes for an EICR', path: '/brief?start=eicr' },
  epc: { label: 'Find an EPC assessor on GOV.UK', href: 'https://www.gov.uk/get-new-energy-certificate' },
  mtd: { label: 'Get quotes from checked accountants', path: '/brief?start=self-assessment' },
}

type SearchItem = { query: string; page: string; clicks: number; impressions: number; ctr: number; position: number }

/** To the Hobwell team on Mondays: where search is closest to paying off (lib/search-console.ts). */
type SearchProgressItem = { customerClicks: number; top20: number; top50: number; companyPagesSeen: number; companyImpressions: number; companyClicks: number }

type SearchWeek = { from: string; to: string; clicks: number; impressions: number; position: number | null }
type BrokenSearchPage = { page: string; impressions: number; status: number; to: string | null }
type BingReport = {
  thisWeek: { from: string; to: string; clicks: number; impressions: number } | null
  lastWeek: { from: string; to: string; clicks: number; impressions: number } | null
  sitemap: { status: string; urls: number; lastRead: string | null } | null
  topSearches: { query: string; impressions: number; clicks: number; position: number | null }[]
}

export function staffSearchReportEmail(report: { nearPageOne: SearchItem[]; lowClicks: SearchItem[]; appearing: SearchItem[]; progress?: SearchProgressItem; companyAdvice?: string; totalClicks: number; totalImpressions: number; weeks?: { thisWeek: SearchWeek; lastWeek: SearchWeek } | null; broken?: BrokenSearchPage[] | null; bing?: BingReport | null; callBacks?: { name: string; on: string; overdue: boolean; note: string | null }[] | null; outreachCounts?: { joined: number; interested: number; contacted: number; 'to-contact': number } | null }, link: (path: string) => string): RenderedEmail {
  const p = report.progress
  const n = (x: number) => x.toLocaleString('en-GB')
  const shortDate = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })
  const range = (w: SearchWeek) => `${shortDate(w.from)} to ${shortDate(w.to)}`
  const change = (now: number, before: number, what: string) => (now === before ? `${what} the same` : `${what} ${now > before ? 'up' : 'down'} ${n(Math.abs(now - before))}${before ? ` (${now > before ? '+' : '−'}${Math.round((Math.abs(now - before) / before) * 100)}%)` : ''}`)
  const w = report.weeks
  const weekBlocks = w
    ? [
        { type: 'p' as const, text: `This week (${range(w.thisWeek)}): ${n(w.thisWeek.clicks)} click${w.thisWeek.clicks === 1 ? '' : 's'} from ${n(w.thisWeek.impressions)} impressions${w.thisWeek.position ? `, average position ${w.thisWeek.position.toFixed(0)}` : ''}.` },
        { type: 'note' as const, text: `Against the week before (${range(w.lastWeek)}, ${n(w.lastWeek.clicks)} clicks, ${n(w.lastWeek.impressions)} impressions): ${change(w.thisWeek.clicks, w.lastWeek.clicks, 'clicks')}, ${change(w.thisWeek.impressions, w.lastWeek.impressions, 'impressions')}.` },
        { type: 'p' as const, text: 'Lower average position numbers are better: 1 is the top of Google, 11 is page two. Google’s figures run 2 to 3 days behind.' },
      ]
    : []
  const bing = report.bing
  const bingBlocks = bing
    ? [
        {
          type: 'p' as const,
          text:
            bing.thisWeek && (bing.thisWeek.impressions || bing.lastWeek?.impressions)
              ? `Bing this week (${range({ ...bing.thisWeek, position: null })}): ${n(bing.thisWeek.clicks)} click${bing.thisWeek.clicks === 1 ? '' : 's'} from ${n(bing.thisWeek.impressions)} impressions${bing.lastWeek ? `. ${change(bing.thisWeek.clicks, bing.lastWeek.clicks, 'Clicks')}, ${change(bing.thisWeek.impressions, bing.lastWeek.impressions, 'impressions')} on the week before` : ''}.`
              : 'Bing: no impressions recorded yet. Bing only counts from the day the site was added (26 December 2026), so the first figures take a few days.',
        },
        ...(bing.sitemap ? [{ type: 'note' as const, text: `Bing sitemap: ${bing.sitemap.status}, ${n(bing.sitemap.urls)} addresses${bing.sitemap.lastRead ? `, last read ${shortDate(bing.sitemap.lastRead)}` : ''}.` }] : []),
        ...bing.topSearches.slice(0, 5).map(s => ({ type: 'note' as const, text: `Bing: “${s.query}”, ${n(s.impressions)} impressions, ${s.clicks} click${s.clicks === 1 ? '' : 's'}${s.position ? `, position ${s.position.toFixed(1)}` : ''}` })),
      ]
    : []
  const callBacks = report.callBacks ?? []
  const oc = report.outreachCounts
  const outreachBlocks = report.callBacks
    ? [
        {
          type: 'p' as const,
          text: callBacks.length
            ? `Trades to call back this week: ${callBacks.length}.${oc ? ` So far ${oc.joined} joined, ${oc.interested} interested, ${oc.contacted} contacted and ${oc['to-contact']} still to contact.` : ''}`
            : `No trade call-backs due this week.${oc ? ` So far ${oc.joined} joined, ${oc.interested} interested, ${oc.contacted} contacted and ${oc['to-contact']} still to contact.` : ''}`,
        },
        ...callBacks.slice(0, 15).map(c => ({ type: 'note' as const, text: `${c.name}: ${c.overdue ? `overdue since ${shortDate(c.on)}` : shortDate(c.on)}${c.note ? `. ${c.note}` : ''}` })),
        ...(callBacks.length ? [{ type: 'button' as const, label: 'Open the tracker', href: link('/admin#outreach-admin') }] : []),
      ]
    : []
  const broken = report.broken ?? []
  const pathOf = (page: string) => page.replace(/^https?:\/\/[^/]+/, '') || '/'
  const brokenBlocks = broken.length
    ? [
        { type: 'p' as const, text: `Fix these first: ${broken.length} page${broken.length === 1 ? '' : 's'} Google shows ${broken.length === 1 ? 'doesn’t' : 'don’t'} load properly, so people who click don’t reach an answer.` },
        ...broken.slice(0, 10).map(b => ({
          type: 'note' as const,
          text: `${pathOf(b.page)}: ${b.status === 0 ? 'no response' : b.status >= 400 ? `error ${b.status}` : `temporary redirect${b.to ? ` to ${pathOf(b.to)}` : ''}`}, ${n(b.impressions)} impressions in 28 days`,
        })),
      ]
    : report.broken
      ? [{ type: 'p' as const, text: 'Every page Google showed in the last 28 days loads properly.' }]
      : []
  const progressBlocks = p
    ? [
        { type: 'p' as const, text: 'Is Google starting to trust the site? A new site sits far down the results until other sites link to it, so watch these grow week to week.' },
        { type: 'note' as const, text: `${p.customerClicks.toLocaleString('en-GB')} clicks from searches other than “hobwell”. ${p.top20} searches in the top 20, ${p.top50} in the top 50.` },
        { type: 'p' as const, text: `Company pages: ${p.companyPagesSeen} appeared in Google, ${p.companyImpressions.toLocaleString('en-GB')} impressions, ${p.companyClicks} click${p.companyClicks === 1 ? '' : 's'}.` },
        ...(report.companyAdvice ? [{ type: 'note' as const, text: report.companyAdvice }] : []),
      ]
    : []
  const path = (page: string) => page.replace(/^https?:\/\/[^/]+/, '') || '/'
  const line = (r: SearchItem) => `“${r.query}” on ${path(r.page)}: position ${r.position.toFixed(1)}, ${r.impressions.toLocaleString('en-GB')} impressions, ${r.clicks} click${r.clicks === 1 ? '' : 's'}`
  return layout({
    subject: w
      ? `Google this week: ${n(w.thisWeek.clicks)} clicks, ${n(w.thisWeek.impressions)} impressions${broken.length ? `, ${broken.length} page${broken.length === 1 ? '' : 's'} to fix` : ''}`
      : `Search this week: ${n(report.totalClicks)} clicks from ${n(report.totalImpressions)} impressions`,
    preheader: w
      ? `${change(w.thisWeek.clicks, w.lastWeek.clicks, 'Clicks')}, ${change(w.thisWeek.impressions, w.lastWeek.impressions, 'impressions')} on the week before.`
      : `${report.nearPageOne.length} searches close to page one, ${report.lowClicks.length} pages that need a better title.`,
    eyebrow: 'For the Hobwell team',
    heading: 'Your week on Google.',
    greeting: 'Hello,',
    blocks: [
      ...weekBlocks,
      ...bingBlocks,
      ...brokenBlocks,
      ...outreachBlocks,
      { type: 'p', text: 'The rest is from Google Search Console, the last 28 days.' },
      ...progressBlocks,
      { type: 'p', text: report.nearPageOne.length ? 'Close to page one (positions 8 to 20). Improve these pages: answer the search in the first lines, add an FAQ, and link to them from related pages.' : 'No searches close to page one yet with enough impressions.' },
      ...report.nearPageOne.map(r => ({ type: 'note' as const, text: line(r) })),
      { type: 'p', text: report.lowClicks.length ? 'Seen but rarely clicked (top positions, under 2% click rate). Rewrite the title and description so they match the search.' : 'No high-ranking pages with a poor click rate.' },
      ...report.lowClicks.map(r => ({ type: 'note' as const, text: `${line(r)}, ${(r.ctr * 100).toFixed(1)}% click rate` })),
      ...(report.appearing.length
        ? [
            { type: 'p' as const, text: 'Searches you’re appearing for, most seen first. A page far down for a search you want is a sign to write or improve the guide for it.' },
            ...report.appearing.map(r => ({ type: 'note' as const, text: line(r) })),
          ]
        : []),
    ],
    reason: 'You’re getting this because your address is in HOBWELL_STAFF_EMAILS.',
    siteUrl: link('/'),
  })
}

/** To the customer after they sign a job off: what to keep (lib/handover.ts), the guarantee and the receipt. */
export function handoverEmail(job: { businessName: string; title: string; completedOn: string | null }, pack: { docs: { name: string; why: string }[]; guaranteeUntil: string | null; nextService: string | null }, receiptUrl: string, link: (path: string) => string): RenderedEmail {
  return layout({
    subject: `Your handover pack: ${job.title}`,
    preheader: 'What to keep from the job, your guarantee and your signed receipt.',
    eyebrow: 'After the job',
    heading: 'Everything to keep from the job.',
    greeting: 'Hi there,',
    blocks: [
      { type: 'p', text: `Thanks for signing off ${job.title} with ${job.businessName}${job.completedOn ? `, finished on ${reminderDay(job.completedOn)}` : ''}. Keep this email: it’s useful if anything goes wrong, and when you sell your home.` },
      ...(pack.guaranteeUntil ? [{ type: 'note' as const, text: `Your guarantee from ${job.businessName} runs until ${pack.guaranteeUntil}. If something goes wrong before then, contact them first.` }] : []),
      ...(pack.docs.length ? [{ type: 'p' as const, text: 'For this kind of work, you should have:' }, ...pack.docs.map(d => ({ type: 'note' as const, text: `${d.name}. ${d.why}` })), { type: 'p' as const, text: `If anything’s missing, ask ${job.businessName} for it now, while the job is fresh.` }] : []),
      ...(pack.nextService ? [{ type: 'note' as const, text: pack.nextService }] : []),
      { type: 'button', label: 'Your signed receipt', href: receiptUrl },
      { type: 'link-line', text: 'Need another job done?', label: 'Get quotes from checked businesses', href: link('/brief') },
    ],
    reason: 'You’re getting this because you signed off a job on Hobwell.',
    siteUrl: link('/'),
  })
}

/** Double opt-in for date reminders (lib/reminders.ts). */
export function dateReminderConfirmEmail(reminders: { label: string; dueOn: string; remindOn: string }[], confirmUrl: string, link: (path: string) => string): RenderedEmail {
  return layout({
    subject: 'Confirm your Hobwell reminders',
    preheader: `${reminders.length} reminder${reminders.length === 1 ? '' : 's'}, starting ${reminderDay(reminders[0].remindOn)}.`,
    eyebrow: 'Date reminders',
    heading: 'One click to turn on your reminders.',
    greeting: 'Hi there,',
    blocks: [
      { type: 'p', text: 'Someone, hopefully you, asked Hobwell to email this address before these dates:' },
      ...reminders.map(r => ({ type: 'note' as const, text: `${r.label}: due ${reminderDay(r.dueOn)}. We’ll remind you on ${reminderDay(r.remindOn)}.` })),
      { type: 'button', label: 'Turn on reminders', href: confirmUrl },
      { type: 'fallback-link', href: confirmUrl },
      { type: 'note', text: 'Each reminder is sent once. If you didn’t ask for this, ignore this email and nothing will be sent. The link works for 7 days.' },
    ],
    reason: 'You’re getting this because this address was entered on hobwell.co.uk.',
    siteUrl: link('/'),
  })
}

/** The reminder itself, with a one-tap way to book and a one-click unsubscribe. */
export function dateReminderEmail(reminder: { kind: string; label: string; dueOn: string }, link: (path: string) => string, unsubscribePath: string): RenderedEmail {
  const action = REMINDER_ACTION[reminder.kind]
  const href = action?.href ?? link(action?.path ?? '/brief')
  return layout({
    subject: `Reminder: ${reminder.label} due ${reminderDay(reminder.dueOn)}`,
    preheader: `Book it in good time: it’s due on ${reminderDay(reminder.dueOn)}.`,
    eyebrow: 'Date reminder',
    heading: `${reminder.label} is due on ${reminderDay(reminder.dueOn)}.`,
    greeting: 'Hi there,',
    blocks: [
      { type: 'p', text: reminder.kind === 'mtd' ? 'Make sure your digital records are up to date and the update is sent through your software before the deadline.' : 'Book it now to get a date that suits you before it’s due. Remember to give your tenants a copy within 28 days.' },
      { type: 'button', label: action?.label ?? 'Get quotes', href },
      { type: 'link-line', text: 'Stop these reminders:', label: 'unsubscribe', href: link(unsubscribePath) },
    ],
    reason: 'You’re getting this because you asked Hobwell for date reminders. Each reminder is sent once.',
    siteUrl: link('/'),
  })
}

/** To the Hobwell team: a visitor's suggestion for the quote analyser's rules (public/hobwell/quote-rules.js). */
export function staffQuoteFeedbackEmail(feedback: { fired: string[]; note: string }, link: (path: string) => string): RenderedEmail {
  return layout({
    subject: 'Quote checker feedback',
    preheader: feedback.note.slice(0, 90) || 'A visitor flagged the quote checker’s results.',
    eyebrow: 'For the Hobwell team',
    heading: 'Feedback on the quote checker.',
    greeting: 'Hello,',
    blocks: [
      { type: 'p', text: feedback.note ? `Their note: “${feedback.note}”` : 'They didn’t add a note.' },
      { type: 'p', text: `Checks that appeared: ${feedback.fired.length ? feedback.fired.join(', ') : 'none'}.` },
      { type: 'p', text: 'To add or improve a check, edit public/hobwell/quote-rules.js. We never receive the quote itself.' },
      { type: 'link-line', text: 'The tool:', label: 'hobwell.co.uk/tools/quote-analyser', href: link('/tools/quote-analyser') },
    ],
    reason: 'You’re getting this because your address is in HOBWELL_STAFF_EMAILS.',
    siteUrl: link('/'),
  })
}

/** To the Hobwell team, the moment a new business account is created, so its checks can start while it's keen. */
export function staffSignupEmail(signup: { businessName: string; trade: string; email: string; cameFrom?: string }, link: (path: string) => string): RenderedEmail {
  return layout({
    subject: `New business: ${signup.businessName} (${signup.trade})`,
    preheader: `${signup.businessName} just signed up on Hobwell.`,
    eyebrow: 'For the Hobwell team',
    heading: 'A new business just signed up.',
    greeting: 'Hello,',
    blocks: [
      { type: 'p', text: `${signup.businessName} · ${signup.trade} · account ${signup.email}` },
      ...(signup.cameFrom ? [{ type: 'p' as const, text: `Came from: ${signup.cameFrom}` }] : []),
      { type: 'p', text: 'They add their company number, areas, ID and insurance next. Checking them quickly, while they’re keen, is the best way to keep them.' },
      { type: 'link-line', text: 'Review checks waiting:', label: 'hobwell.co.uk/admin', href: link('/admin') },
    ],
    reason: 'You’re getting this because your address is in HOBWELL_STAFF_EMAILS.',
    siteUrl: link('/'),
  })
}

const pounds = (pence: number) => `£${(pence / 100).toLocaleString('en-GB', { minimumFractionDigits: pence % 100 ? 2 : 0, maximumFractionDigits: 2 })}`

export function quoteAcceptConfirmEmail(quote: { businessName: string; title: string; pricePence: number }, confirmUrl: string, link: (path: string) => string): RenderedEmail {
  return layout({
    subject: `Confirm you’re accepting ${quote.businessName}’s quote`,
    preheader: `${quote.title}, ${pounds(quote.pricePence)}.`,
    eyebrow: 'Accepting a quote',
    heading: 'One click to confirm.',
    greeting: 'Hi there,',
    blocks: [
      { type: 'p', text: `You asked to accept ${quote.businessName}’s quote for “${quote.title}” at ${pounds(quote.pricePence)}. Confirm it and we’ll let them know, with this email address so they can get in touch.` },
      { type: 'button', label: 'Confirm I accept', href: confirmUrl },
      { type: 'fallback-link', href: confirmUrl },
      { type: 'note', text: 'Didn’t ask for this? Ignore this email and nothing happens. The link works for 7 days. Hobwell doesn’t take payment for this job: you pay the business directly.' },
    ],
    reason: 'You’re getting this because this address was entered to accept a quote on Hobwell.',
    siteUrl: link('/'),
  })
}

export function quoteAcceptedEmail(person: { name: string }, quote: { title: string; pricePence: number; customerEmail: string }, link: (path: string) => string): RenderedEmail {
  return layout({
    subject: `Quote accepted: ${quote.title}`,
    preheader: `${pounds(quote.pricePence)}, accepted by ${quote.customerEmail}.`,
    eyebrow: 'Quote accepted',
    heading: 'Your quote was accepted.',
    greeting: `Hi ${firstName(person.name)},`,
    blocks: [
      { type: 'p', text: `Your customer accepted your quote for “${quote.title}” at ${pounds(quote.pricePence)}. Their email is ${quote.customerEmail}.` },
      { type: 'p', text: 'When the job’s finished, mark it done on your dashboard. We’ll ask the customer to confirm it went as quoted, and once they do it counts on your Hobwell record.' },
      { type: 'button', label: 'Go to your quote links', href: link('/trade#quote-links') },
    ],
    reason: 'You’re getting this because you sent this quote with a Hobwell quote link.',
    siteUrl: link('/'),
  })
}

const dayMonthYear = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/London' })

/** To a homeowner with an open brief, when a checked professional who could take it has a free slot (lib/slots.ts). */
export function slotOfferEmail(person: { name: string }, slot: { businessName: string; trade: string; when: string; discount: number; briefTitle: string }, offerUrl: string, link: (path: string) => string): RenderedEmail {
  const offer = slot.discount ? ` They’re offering ${slot.discount}% off their quote for a job booked into that slot.` : ''
  return layout({
    subject: `A checked ${slot.trade.toLowerCase()} professional is free ${slot.when.split(',')[0]}`,
    preheader: `${slot.businessName} could do “${slot.briefTitle}”.${offer}`,
    eyebrow: 'Free slot',
    heading: `${slot.businessName} has a free slot.`,
    greeting: `Hi ${firstName(person.name)},`,
    blocks: [
      { type: 'p', text: `${slot.businessName} had a gap open up on ${slot.when}, and they cover your area for “${slot.briefTitle}”.${offer} Their ID and insurance are checked by Hobwell, like everyone who quotes on your brief.` },
      { type: 'p', text: 'If you’d like them to quote, ask them below. They’ll quote through Hobwell like the others, and nothing is booked until you choose.' },
      { type: 'button', label: 'See the slot and ask them to quote', href: offerUrl },
      { type: 'fallback-link', href: offerUrl },
      { type: 'note', text: 'We only send these about a job you’ve asked for help with, at most one a day, and never once you’ve chosen someone.' },
    ],
    reason: 'You’re getting this because you have an open job brief on Hobwell.',
    siteUrl: link('/'),
  })
}

/** To the customer, when the business invoices a quote they accepted (lib/invoices.ts). */
export function invoiceIssuedEmail(inv: { businessName: string; number: string; title: string; duePence: number; dueOn: string }, invoiceUrl: string, link: (path: string) => string): RenderedEmail {
  const due = inv.dueOn <= new Date().toISOString().slice(0, 10) ? 'due now' : `due by ${dayMonthYear(inv.dueOn)}`
  return layout({
    subject: `Invoice ${inv.number} from ${inv.businessName}`,
    preheader: `${pounds(inv.duePence)} for “${inv.title}”, ${due}.`,
    eyebrow: 'Invoice',
    heading: `${inv.businessName} sent you an invoice.`,
    greeting: 'Hello,',
    blocks: [
      { type: 'p', text: `Invoice ${inv.number} is for “${inv.title}”: ${pounds(inv.duePence)} to pay, ${due}. It shows how ${inv.businessName} would like to be paid.` },
      { type: 'button', label: 'See the invoice', href: invoiceUrl },
      { type: 'fallback-link', href: invoiceUrl },
      { type: 'note', text: `You pay ${inv.businessName} directly; Hobwell never takes payment for the job. When they mark it paid, we’ll email you a receipt, and the invoice page stays as your record for any warranty claim.` },
    ],
    reason: 'You’re getting this because you accepted this business’s quote on Hobwell.',
    siteUrl: link('/'),
  })
}

/** To the customer, when the business marks the invoice paid. The invoice page now shows it as a receipt. */
export function invoiceReceiptEmail(inv: { businessName: string; number: string; title: string; amountPence: number; method: string }, invoiceUrl: string, link: (path: string) => string): RenderedEmail {
  return layout({
    subject: `Receipt: invoice ${inv.number} from ${inv.businessName} is paid`,
    preheader: `${inv.businessName} confirmed they’ve been paid for “${inv.title}”.`,
    eyebrow: 'Receipt',
    heading: 'Paid. Here’s your receipt.',
    greeting: 'Hello,',
    blocks: [
      { type: 'p', text: `${inv.businessName} has marked invoice ${inv.number} for “${inv.title}” as paid in full (${pounds(inv.amountPence)}, ${inv.method.toLowerCase()}).` },
      { type: 'button', label: 'See your receipt', href: invoiceUrl },
      { type: 'fallback-link', href: invoiceUrl },
      { type: 'note', text: 'Keep this email or the receipt page: it shows what was done, when, and what you paid, which helps with any warranty claim.' },
    ],
    reason: 'You’re getting this because you accepted this business’s quote on Hobwell.',
    siteUrl: link('/'),
  })
}

export function quoteOutcomeEmail(quote: { businessName: string; title: string }, outcomeUrl: string, link: (path: string) => string): RenderedEmail {
  return layout({
    subject: `Did ${quote.businessName} do the job as quoted?`,
    preheader: 'One click. It helps the next person decide.',
    eyebrow: 'How did it go?',
    heading: 'Was it done as quoted?',
    greeting: 'Hi there,',
    blocks: [
      { type: 'p', text: `${quote.businessName} says the job “${quote.title}” is finished. Was it done as quoted? Your answer goes on their public Hobwell record, without your name or email.` },
      { type: 'button', label: 'Tell us how it went', href: outcomeUrl },
      { type: 'fallback-link', href: outcomeUrl },
      { type: 'note', text: 'If something went wrong, say so. It’s recorded, not published as a review, and it doesn’t affect any guarantee you have.' },
    ],
    reason: 'You’re getting this because you accepted this quote on Hobwell.',
    siteUrl: link('/'),
  })
}

const visitDay = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/London' })

export function neighbourOfferEmail(visit: { businessName: string; title: string; visitOn: string; discount: number }, shareUrl: string, link: (path: string) => string): RenderedEmail {
  const offer = visit.discount ? `, and ${visit.businessName} is offering neighbours ${visit.discount}% off if they book for the same day` : ''
  return layout({
    subject: `Your visit from ${visit.businessName} is on ${visitDay(visit.visitOn)}`,
    preheader: 'A link to share with your neighbours, if you’d like to.',
    eyebrow: 'Your visit is booked',
    heading: 'See you on the day.',
    greeting: 'Hi there,',
    blocks: [
      { type: 'p', text: `${visit.businessName} has booked “${visit.title}” for ${visitDay(visit.visitOn)}${offer}.` },
      { type: 'p', text: 'If neighbours need the same done, you can share this link in your street’s WhatsApp group. It shows the business, its checks and the day, never your name, address or price.' },
      { type: 'button', label: 'See your neighbour link', href: shareUrl },
      { type: 'fallback-link', href: shareUrl },
      { type: 'note', text: 'Sharing is entirely up to you. Hobwell never contacts your neighbours.' },
    ],
    reason: 'You’re getting this because you accepted a quote on Hobwell.',
    siteUrl: link('/'),
  })
}

export function neighbourRequestEmail(
  person: { name: string },
  request: { job: string; visitOn: string; name: string; email: string; phone: string; postcode: string; note: string },
  link: (path: string) => string,
): RenderedEmail {
  return layout({
    subject: `A neighbour wants a visit on ${visitDay(request.visitOn)}`,
    preheader: `${request.name} in ${request.postcode}.`,
    eyebrow: 'Neighbour request',
    heading: 'Same street, same day.',
    greeting: `Hi ${firstName(person.name)},`,
    blocks: [
      { type: 'p', text: `${request.name} (${request.postcode}) saw your visit for “${request.job}” on ${visitDay(request.visitOn)} and would like you to call in too.` },
      { type: 'p', text: `Email: ${request.email}${request.phone ? ` · Phone: ${request.phone}` : ''}` },
      ...(request.note ? [{ type: 'note' as const, text: `They said: “${request.note}”` }] : []),
      { type: 'p', text: 'Get in touch with them directly to arrange it. You can send them a quote link from your dashboard.' },
      { type: 'button', label: 'Go to your quote links', href: link('/trade#quote-links') },
    ],
    reason: 'You’re getting this because you shared a neighbour offer through a Hobwell quote link.',
    siteUrl: link('/'),
  })
}

export function companyBlockedEmail(person: { name: string }, company: { businessName: string; companyNumber: string; reason: string }, link: (path: string) => string): RenderedEmail {
  return layout({
    subject: `New jobs are paused: Companies House shows ${company.businessName} ${company.reason}`,
    preheader: 'This happens automatically when the official register changes.',
    eyebrow: 'Jobs paused',
    heading: 'We’ve paused new jobs for now.',
    greeting: `Hi ${firstName(person.name)},`,
    blocks: [
      { type: 'p', text: `Our daily check of the Companies House register shows that company ${company.companyNumber} ${company.reason}. While that’s the case, Hobwell can’t send you new briefs, and your public Hobwell record is offline.` },
      { type: 'p', text: 'This is automatic and applies to every business the same way. As soon as the register shows the company as active again, everything switches back on without you needing to do anything. Jobs you’ve already been chosen for aren’t affected.' },
      { type: 'button', label: 'Check your dashboard', href: link('/trade#profile') },
      { type: 'note', text: 'If the register is wrong, or you’ve entered the wrong company number, update it on Companies House or on your dashboard.' },
    ],
    reason: 'You’re getting this because your business is on Hobwell with a Companies House number.',
    siteUrl: link('/'),
  })
}

export function companyRestoredEmail(person: { name: string }, company: { businessName: string; companyNumber: string }, link: (path: string) => string): RenderedEmail {
  return layout({
    subject: `${company.businessName} is active again: new jobs are back on`,
    preheader: 'Companies House shows your company as active.',
    eyebrow: 'Jobs back on',
    heading: 'You’re back on.',
    greeting: `Hi ${firstName(person.name)},`,
    blocks: [
      { type: 'p', text: `Companies House now shows company ${company.companyNumber} as active, so Hobwell can send you new briefs again and your public record is back online.` },
      { type: 'button', label: 'Go to your dashboard', href: link('/trade') },
    ],
    reason: 'You’re getting this because your business is on Hobwell with a Companies House number.',
    siteUrl: link('/'),
  })
}

export function feeApprovalEmail(person: { name: string }, job: { title: string }, link: (path: string) => string): RenderedEmail {
  return layout({
    subject: `A customer chose you: approve the match fee to get their details`,
    preheader: 'Your bank asked you to approve this payment.',
    eyebrow: 'Action needed',
    heading: 'You’ve been chosen.',
    greeting: `Hi ${firstName(person.name)},`,
    blocks: [
      { type: 'p', text: `A customer chose your quote for “${job.title}”, but your bank asked you to approve the match fee first. Approve it and their details appear straight away.` },
      { type: 'button', label: 'Approve and see the customer', href: link('/trade#billing') },
      { type: 'note', text: 'The customer can choose someone else if you don’t approve it soon.' },
    ],
    reason: 'You’re getting this because a customer chose your quote on Hobwell.',
    siteUrl: link('/'),
  })
}

/** To the customer: a professional quoted for their job. */
/** One email a day at most, listing the check-ins that are due. Every one carries a one-click unsubscribe. */
export function remindersEmail(
  person: { name: string },
  items: { title: string; notes: string | null; dueOn: string; overdue: boolean }[],
  link: (path: string) => string,
  paths: { manage: string; unsubscribe: string },
): RenderedEmail {
  const date = (day: string) => new Date(`${day}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })
  const count = items.length
  return layout({
    subject: count === 1 ? `Check-in due: ${items[0].title}` : `${count} check-ins due`,
    preheader: count === 1 ? items[0].title : `${items[0].title}, and ${count - 1} more.`,
    eyebrow: 'Your check-ins',
    heading: count === 1 ? 'One thing to look at.' : `${count} things to look at.`,
    greeting: `Hi ${firstName(person.name)},`,
    blocks: [
      { type: 'p', text: 'You asked us to give you a nudge, so you don’t have to keep it all in your head.' },
      { type: 'list', items: items.slice(0, 12).map(i => ({ title: i.title, text: `${i.overdue ? 'Was due' : 'Due'} ${date(i.dueOn)}.${i.notes ? ' ' + i.notes : ''}`, href: link(paths.manage), cta: 'Mark it done' })) },
      ...(count > 12 ? [{ type: 'p' as const, text: `And ${count - 12} more on your list.` }] : []),
      { type: 'button', label: 'See all my check-ins', href: link(paths.manage) },
      { type: 'note', text: `Don’t want these emails? Turn them off in one click: ${link(paths.unsubscribe)}` },
    ],
    reason: 'You’re getting this because you saved check-ins with email reminders on Hobwell.',
    siteUrl: link('/'),
  })
}

// Quotes are compared blind, so this email never names the business. Names appear once the customer chooses.
export function quoteReceivedEmail(person: { name: string }, job: { title: string; pence: number }, link: (path: string) => string): RenderedEmail {
  const price = `£${(job.pence / 100).toLocaleString('en-GB', { minimumFractionDigits: job.pence % 100 ? 2 : 0 })}`
  return layout({
    subject: `New quote for “${job.title}”: ${price}`,
    preheader: 'A checked professional has quoted. Compare it on your jobs page.',
    eyebrow: 'New quote',
    heading: `A checked professional quoted ${price}.`,
    greeting: `Hi ${firstName(person.name)},`,
    blocks: [
      { type: 'p', text: `You have a new quote for “${job.title}”. Compare what’s included, their checked credentials and track record side by side with any others. Names stay hidden until you choose, so you can judge on merit.` },
      { type: 'button', label: 'Compare quotes', href: link('/jobs') },
      { type: 'note', text: 'Your details stay private until you choose someone. There’s no obligation to choose anyone.' },
    ],
    reason: 'You’re getting this because you sent a brief on Hobwell.',
    siteUrl: link('/'),
  })
}

/** To the customer: someone suitable can now quote on a brief nobody could take at first. */
export function matchedLaterEmail(person: { name: string }, job: { title: string; count: number }, link: (path: string) => string): RenderedEmail {
  return layout({
    subject: `Good news: your brief has been sent`,
    preheader: `“${job.title}” has gone to checked professionals near you.`,
    eyebrow: 'Your brief',
    heading: 'We’ve found people for your job.',
    greeting: `Hi ${firstName(person.name)},`,
    blocks: [
      { type: 'p', text: `“${job.title}” has now gone to ${job.count === 1 ? 'a checked professional' : `${job.count} checked professionals`} near you, verified for this kind of work. Quotes will arrive on your jobs page.` },
      { type: 'button', label: 'Go to your jobs', href: link('/jobs') },
    ],
    reason: 'You’re getting this because you sent a brief on Hobwell.',
    siteUrl: link('/'),
  })
}

/** To the customer, a few days after choosing: did the job go ahead? */
/** The morning before the customer's start day, to the trade: where, who, and the price that was agreed. */
export function dayBeforeTradeEmail(
  person: { name: string },
  job: { title: string; customerName: string; phone: string; address: string; pence: number | null; startOn: string },
  link: (path: string) => string,
): RenderedEmail {
  const price = job.pence ? `£${(job.pence / 100).toLocaleString('en-GB', { minimumFractionDigits: job.pence % 100 ? 2 : 0 })}` : null
  const day = new Date(`${job.startOn}T12:00:00Z`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/London' })
  return layout({
    subject: `Tomorrow: ${job.title}`,
    preheader: `${firstName(job.customerName)} is expecting you ${day}.`,
    eyebrow: 'Job tomorrow',
    heading: `${firstName(job.customerName)} is expecting you tomorrow.`,
    greeting: `Hi ${firstName(person.name)},`,
    blocks: [
      { type: 'p', text: `${job.customerName} set ${day} as the start day for “${job.title}”.` },
      { type: 'note', text: `Where: ${job.address}\nPhone: ${job.phone}${price ? `\nAgreed price: ${price}` : ''}` },
      { type: 'p', text: 'If anything changes the price, agree the new price with them in writing before the extra work. The customer marks each step of the job, and it all counts on your record.' },
      { type: 'button', label: 'Open the job', href: link('/trade#jobs') },
      { type: 'p', text: 'Can’t make it? Let the customer know today, and they can change the start day on Hobwell.' },
    ],
    reason: 'You’re getting this because a customer set a start day for your job on Hobwell.',
    siteUrl: link('/'),
  })
}

/** The morning work is due to start: the agreed terms again, and one tap to mark it started. */
export function startDayEmail(
  person: { name: string },
  job: { title: string; businessName: string; pence: number | null; when: string | null },
  link: (path: string) => string,
): RenderedEmail {
  const price = job.pence ? `£${(job.pence / 100).toLocaleString('en-GB', { minimumFractionDigits: job.pence % 100 ? 2 : 0 })}` : null
  return layout({
    subject: `Today: ${job.businessName} is due to start`,
    preheader: 'What you agreed, in one place, before work begins.',
    eyebrow: 'Start day',
    heading: `${job.businessName} is due today`,
    greeting: `Hi ${firstName(person.name)},`,
    blocks: [
      { type: 'p', text: `Today is the start day you agreed for “${job.title}”. Before work begins, here’s what you agreed:` },
      ...(price ? [{ type: 'note' as const, text: `Price: ${price}, as quoted. The quote on your jobs page is your written record of what’s included.` }] : []),
      { type: 'note', text: 'Paying: a small deposit, or paying for materials up front, is normal. Don’t pay most of the price before the work is done.' },
      { type: 'note', text: 'Changes: if the price needs to change, agree the new price in writing before the extra work starts.' },
      { type: 'button', label: 'Mark work started', href: link('/jobs') },
      { type: 'p', text: 'If the day has moved, change it on your jobs page and we’ll remind you on the new day instead.' },
    ],
    reason: 'You’re getting this because you set a start day for a job on Hobwell.',
    siteUrl: link('/'),
  })
}

export function followUpEmail(person: { name: string }, job: { title: string; businessName: string }, link: (path: string) => string): RenderedEmail {
  return layout({
    subject: `How’s it going with ${job.businessName}?`,
    preheader: 'One tap to tell us whether the job went ahead.',
    eyebrow: 'Quick check',
    heading: 'Did the job go ahead?',
    greeting: `Hi ${firstName(person.name)},`,
    blocks: [
      { type: 'p', text: `A few days ago you chose ${job.businessName} for “${job.title}”. Let us know how it’s going. It takes one tap and keeps Hobwell fair.` },
      { type: 'button', label: 'Tell us how it went', href: link('/jobs') },
      { type: 'p', text: 'If anything went wrong, reply to this email and we’ll help put it right.' },
    ],
    reason: 'You’re getting this because you chose a quote on Hobwell.',
    siteUrl: link('/'),
  })
}

/** The reply to a quote forwarded to Hobwell's quote inbox (lib/quote-inbox.ts, app/api/inbound/quote). */
type QuoteEvidence = {
  proof: import('@/lib/email-proof').EmailProof | null
  pdf: import('@/lib/pdf-facts').PdfFacts | null
  bank: import('@/lib/invoice-bank').InvoiceBank
  extras?: import('@/lib/check/quote-extras').Extra[]
}

/** "Is this email genuine?", "Was the PDF changed?" and "Do the bank details match?", in plain words. */
function evidenceBlocks(e: QuoteEvidence, companyNumber: string | null): Block[] {
  const blocks: Block[] = []
  const p = e.proof
  if (p) {
    const domain = p.fromDomain ?? 'the sender’s address'
    if (p.status === 'verified' && p.freeMail) blocks.push({ type: 'p', text: `Is the email genuine? It really was sent from that ${domain} address: its signature checks out. But it’s a personal email service, so it can’t be tied to a company. Check the company by its number instead.` })
    else if (p.status === 'verified') {
      const match = companyNumber && p.siteCompanies.includes(companyNumber)
      const other = p.siteCompanies.length && companyNumber && !match
      blocks.push({ type: 'p', text: `Is the email genuine? Yes: it was signed by ${domain}’s own mail server${p.sentOn ? ` on ${p.sentOn}` : ''}, and hasn’t been changed since.${match ? ` ${domain}’s website shows company ${companyNumber}, the same company as in the quote.` : other ? '' : p.siteCompanies.length ? ` ${domain}’s website shows company ${p.siteCompanies[0]}.` : ''}` })
      if (other) blocks.push({ type: 'note', text: `${domain}’s website shows a different company number (${p.siteCompanies.join(', ')}) from the one in the quote (${companyNumber}). Ask the business which company you’d be contracting with.` })
    } else if (p.status === 'changed') blocks.push({ type: 'note', text: `Is the email genuine? Its signature no longer matches: the email was changed after ${domain} sent it. Don’t rely on any bank details in it. Call the business on a number you already trust and confirm them.` })
    else if (p.status === 'other-signer') blocks.push({ type: 'p', text: `Is the email genuine? It was signed by ${p.signer}, not by ${domain} itself (often an emailing service used by the business). That proves it wasn’t changed in transit, but not that ${domain} sent it.` })
    else if (p.status === 'unsigned') blocks.push({ type: 'note', text: `Is the email genuine? It has no signature, so we can’t confirm it came from ${domain}. That’s common for small businesses, but be careful with any bank details in it: confirm them by phone.` })
    else blocks.push({ type: 'p', text: `Is the email genuine? We couldn’t check its signature (this often happens with older emails, after a business changes its keys).` })
  }
  if (e.pdf?.madeWith && !e.pdf.editedWith && !e.pdf.savedAgain && !e.pdf.modifiedAfter) blocks.push({ type: 'p', text: `The PDF was made with ${e.pdf.madeWith} and shows no sign of being changed since.` })
  else if (e.pdf && (e.pdf.editedWith || ((e.pdf.savedAgain || e.pdf.modifiedAfter) && e.pdf.madeWith)))
    blocks.push({ type: 'note', text: `The PDF ${e.pdf.madeWith ? `was made with ${e.pdf.madeWith}, then ` : ''}changed afterwards${e.pdf.editedWith ? ` with ${e.pdf.editedWith}` : ''}. That can be innocent, but a fake invoice is usually a real one with the bank details edited. Before paying, call the business on a number you already trust and confirm their bank details.` })
  if (p && !p.freeMail && p.fromDomain && (p.dmarc === 'missing' || p.dmarc === 'none'))
    blocks.push({ type: 'p', text: `${p.fromDomain} doesn’t tell email providers to block forged email (it has no DMARC protection), so anyone could send email that appears to come from it. Be extra careful if an email from them ever changes the bank details.` })
  for (const x of e.extras ?? []) blocks.push({ type: x.serious ? 'note' : 'p', text: x.text })
  if (e.bank.result === 'match') blocks.push({ type: 'p', text: 'The bank details in the quote match the account Hobwell has checked for this business.' })
  else if (e.bank.result === 'no-match') blocks.push({ type: 'note', text: 'The bank details in the quote don’t match the account Hobwell has checked for this business. Don’t pay yet: call them on a number you already trust (not one from this email) and confirm their details.' })
  else if (e.bank.found && e.bank.result === 'not-checked') blocks.push({ type: 'p', text: 'The quote includes bank details. This business hasn’t had its bank account checked on Hobwell, so confirm them by phone before paying.' })
  for (const x of payeeSentences(e.bank)) blocks.push({ type: x.serious ? 'note' : 'p', text: x.text })
  return blocks
}

export function quoteInboxReplyEmail(a: QuoteAnalysis, inbox: string, link: (path: string) => string, evidence: QuoteEvidence = { proof: null, pdf: null, bank: { found: false, result: null } }): RenderedEmail {
  const tag = 'utm_source=quote-inbox&utm_medium=email'
  const blocks: Block[] = evidenceBlocks(evidence, a.company?.number ?? null)
  if (!a.readable) {
    blocks.push({
      type: 'p',
      text: a.empty
        ? 'We couldn’t read any text in what you sent. If the quote is a photo or a scanned PDF, type the company name and price into the free checks instead.'
        : 'There wasn’t enough in your email for us to check. We look for the company’s name or number, what the job is and the total price. Forward the tradesperson’s own email or attach their PDF quote, or type the details into the free checks.',
    })
    blocks.push({ type: 'button', label: 'Check a company or a price', href: link(`/#check`) })
  }
  if (a.company) {
    const c = a.company
    blocks.push({ type: 'p', text: `${c.name} (company ${c.number}): ${c.label}. ${c.summary}` })
    if (c.warnings.length) blocks.push({ type: 'note', text: `Worth asking about: ${c.warnings.join('; ')}.` })
    blocks.push({ type: 'button', label: 'See the full company check', href: link(`/check/${c.number}?${tag}`) })
    if (!c.onHobwell && c.trading) {
      blocks.push({ type: 'p', text: 'Hobwell hasn’t checked their ID or insurance yet. Before you pay a deposit, you can ask them to get checked: it’s one message from your phone, and it’s free for them.' })
      blocks.push({ type: 'button', label: 'Ask them to get checked', href: link(`/check/${c.number}?${tag}#ask-section`) })
    }
    if (c.onHobwell) blocks.push({ type: 'p', text: 'Good news: this business is checked on Hobwell. Its company check links to its ID, insurance and trade checks.' })
  } else if (a.companyNotFound) {
    blocks.push({ type: 'p', text: 'We couldn’t find a limited company in the quote. Ask them for their company number, or look the name up yourself. If they’re a sole trader they won’t be on the register, so ask for proof of insurance and a fixed address instead.' })
    blocks.push({ type: 'button', label: 'Check a company', href: link(`/check?${tag}`) })
  }
  if (a.check) {
    const c = a.check
    blocks.push({ type: 'p', text: `${c.headline}. The typical UK range for “${c.job.name}” is £${c.low}–£${c.high}. ${c.detail}` })
    blocks.push({ type: 'button', label: 'See the price check', href: link(`/tools/quote-analyser?job=${encodeURIComponent(c.job.slug)}&price=${c.price}&${tag}`) })
  } else if (a.price) {
    blocks.push({ type: 'p', text: `We found a total of £${a.price.toLocaleString('en-GB')}, but couldn’t match the job to one of our UK price ranges. Pick the job yourself to see how it compares.` })
    blocks.push({ type: 'button', label: 'Check the price', href: link(`/tools/quote-analyser?price=${a.price}&${tag}`) })
  }
  if (a.claims.length) blocks.push({ type: 'note', text: `The quote mentions ${a.claims.join(' and ')}. Look the business up on that official register before the work starts: being registered is a legal requirement for some work, like gas.` })
  blocks.push({ type: 'p', text: `Paying a deposit? Keep it to what’s needed for materials, and pay by credit card where you can: for £100 to £30,000, Section 75 means the card company shares responsibility. Getting other quotes? Forward each one to ${inbox}, or get up to three from checked professionals.` })
  if (!evidence.proof) blocks.push({ type: 'p', text: `Want to know if the email itself is genuine? Forward it again “as attachment” (in Gmail: the three dots, then Forward as attachment; in Outlook: More, then Forward as attachment). That keeps the business’s own signature, so we can check it really came from them and wasn’t changed.` })
  blocks.push({ type: 'button', label: 'Get quotes from checked professionals', href: link(`/brief?${tag}`) })
  return layout({
    subject: a.company ? `Your quote check: ${a.company.name}` : 'Your quote check',
    preheader: a.company ? `${a.company.label}${a.check ? ` · ${a.check.headline}` : ''}` : a.check ? a.check.headline : 'What we found in the quote you forwarded',
    eyebrow: 'Quote check',
    heading: a.company ? `Here’s what we found about ${a.company.name}.` : 'Here’s what we found in your quote.',
    greeting: 'Hello,',
    blocks,
    reason: `You’re getting this because you forwarded a quote to ${inbox}. We don’t keep the quote. Facts about companies come from Companies House; this isn’t a recommendation of any business.`,
    siteUrl: link('/'),
  })
}

/** Mondays, to a trade: home projects granted planning permission in its areas last week (lib/planning.ts). */
export function planningDigestEmail(input: { businessName: string; summary: PlanningSummary }, link: (path: string) => string, unsubscribeUrl: string): RenderedEmail {
  const s = input.summary
  const day = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })
  return layout({
    subject: `${plural(s.total, 'home project', 'home projects')} approved in your areas this week`,
    preheader: s.byKind.slice(0, 3).map(k => `${k.count} ${k.kind.toLowerCase()}`).join(', '),
    eyebrow: 'Planning approvals near you',
    heading: 'Work that’s on its way, near you.',
    greeting: `Morning ${input.businessName},`,
    blocks: [
      { type: 'p', text: `${plural(s.total, 'home project', 'home projects')} got planning permission last week in the postcode districts you cover. Those homeowners will soon be looking for a builder, and often an electrician, plumber and plasterer too.` },
      ...s.byKind.slice(0, 8).map(k => ({ type: 'p' as const, text: `• ${k.kind}: ${k.count}` })),
      { type: 'p', text: `By district: ${s.byDistrict.map(d => `${d.district} (${d.count})`).join(', ')}.` },
      { type: 'p', text: `Most recent: ${s.recent.slice(0, 10).map(r => `${r.kind.toLowerCase()} in ${r.district} (${day(r.decided)})`).join('; ')}.` },
      { type: 'note', text: 'We never share addresses. These are private homes, and a planning notice isn’t an invitation to call. The way to reach these homeowners is to be the business they find when they look for quotes: a complete, checked Hobwell profile.' },
      { type: 'button', label: 'Check your Hobwell profile', href: link('/trade?utm_source=planning-digest&utm_medium=email') },
      { type: 'link-line', text: 'Don’t want these on Mondays?', label: 'Stop planning emails', href: unsubscribeUrl },
    ],
    reason: 'You’re getting this because your Hobwell business account covers these postcode districts. Planning data from council registers, via UK PlanIt.',
    siteUrl: link('/'),
  })
}

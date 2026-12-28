// The side panel. It reads the current tab only when the person clicks the toolbar icon or "Check this page"
// (Chrome's activeTab), or as they browse if they turned on "Check pages automatically" (which asks Chrome first).
// Everything shown is built with text nodes, never HTML from the page or the API, so a page can't inject into it.

const API = 'https://hobwell.co.uk'
// Hobwell's own company number appears in its page footers: never a contractor.
const OWN_NUMBERS = new Set(['17643305'])
const AUTO_ORIGINS = { origins: ['https://*/*', 'http://*/*'] }
const $ = id => document.getElementById(id)
let lastUrl = ''

function el(tag, props = {}, ...children) {
  const node = document.createElement(tag)
  for (const [k, v] of Object.entries(props)) {
    if (k === 'class') node.className = v
    else if (k === 'text') node.textContent = v
    else if (k.startsWith('on')) node.addEventListener(k.slice(2), v)
    else node.setAttribute(k, v)
  }
  for (const c of children) if (c) node.append(c)
  return node
}

const status = text => ($('status').textContent = text)
const day = iso => (iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '')
const normalise = raw => {
  const n = String(raw).toUpperCase().replace(/\s+/g, '')
  return /^((SC|NI|OC|SO|NC)\d{6}|\d{6,8})$/.test(n) ? (/^\d+$/.test(n) ? n.padStart(8, '0') : n) : null
}

async function api(path) {
  const res = await fetch(`${API}${path}`, { credentials: 'omit', cache: 'no-store' })
  if (res.status === 429) throw new Error('Lots of checks just now. Please try again in a few minutes.')
  if (!res.ok) return null
  return res.json()
}

function download(name, text) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/vc+jwt' }))
  const a = el('a', { href: url, download: name })
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 5000)
}

/** One company's card: standing, warnings, Hobwell's checks, and the record for the agent's file. */
function card(v, source) {
  const c = v.credential.credentialSubject
  const isTrade = v.kind === 'trade'
  const number = isTrade ? c.company?.number : c.number
  const name = c.name || `Company ${number}`
  const items = []
  let badge
  if (isTrade) {
    badge = c.allCurrent ? el('span', { class: 'badge', text: 'Checked by Hobwell: all checks current' }) : el('span', { class: 'badge mid', text: 'Checked by Hobwell: a check needs renewing' })
    for (const k of c.checks || []) items.push(`${k.label}: ${k.status}${k.expiresOn ? `, until ${day(k.expiresOn)}` : ''}`)
    if (c.company?.status && c.company.status !== 'active' && c.company.status !== 'not-a-company') items.push(`Company: ${c.company.status}${c.company.registerStatus ? ` (${c.company.registerStatus})` : ''}`)
  } else {
    if (c.status === 'not-found') badge = el('span', { class: 'badge bad', text: 'Not on the Companies House register' })
    else if (c.status === 'not-active') badge = el('span', { class: 'badge bad', text: c.reason ? `Register: ${c.reason}` : `Register: ${c.registerStatus}` })
    else badge = c.goodStanding ? el('span', { class: 'badge', text: 'Active and up to date at Companies House' }) : el('span', { class: 'badge mid', text: 'Active, but filings are overdue' })
    if (c.incorporatedOn) items.push(`Incorporated ${day(c.incorporatedOn)}`)
    if (c.accountsOverdue) items.push('Accounts overdue')
    if (c.confirmationStatementOverdue) items.push('Confirmation statement overdue')
    if (c.insolvencyHistory) items.push('Has an insolvency history')
    items.push('ID and insurance not checked by Hobwell')
  }
  const petition = !isTrade && c.gazettePetition
    ? el('p', { class: 'alert' }, `A petition to wind up this company was published in The Gazette on ${day(c.gazettePetition.published)}. `, el('a', { href: c.gazettePetition.url, target: '_blank', rel: 'noopener', text: 'Read the notice' }))
    : null
  const summary = [
    `Hobwell check, ${new Date().toLocaleString('en-GB')}: ${name}${number ? ` (company ${number})` : ''}.`,
    badge.textContent + '.',
    ...items.map(i => `${i}.`),
    petition ? `Gazette winding-up petition published ${day(c.gazettePetition.published)}: ${c.gazettePetition.url}.` : '',
    `Signed verification: ${v.page}`,
    source ? `Seen on: ${source}` : '',
  ].filter(Boolean).join(' ')
  const actions = el(
    'div',
    { class: 'actions' },
    el('a', { href: number ? `${API}/check/${encodeURIComponent(number)}?utm_source=contractor-extension` : v.page, target: '_blank', rel: 'noopener', text: 'Full check' }),
    el('button', { type: 'button', class: 'quiet', text: 'Save signed record', onclick: () => download(`hobwell-${number || 'business'}-${new Date().toISOString().slice(0, 10)}.jwt`, v.jws) }),
    el('button', {
      type: 'button',
      class: 'quiet',
      text: 'Copy summary',
      onclick: async e => {
        await navigator.clipboard.writeText(summary).catch(() => {})
        e.target.textContent = 'Copied'
        setTimeout(() => (e.target.textContent = 'Copy summary'), 1500)
      },
    }),
    !isTrade && c.status === 'active' ? el('a', { href: `${API}/check/${encodeURIComponent(number)}?utm_source=contractor-extension#ask-section`, target: '_blank', rel: 'noopener', text: 'Ask them to get checked' }) : null,
  )
  return el('li', { class: 'card' }, el('h2', { text: name }), el('span', { class: 'num', text: number ? `Company ${number}${isTrade && c.trade ? ` · ${c.trade}` : ''}` : c.trade || '' }), badge, petition, items.length ? el('ul', { class: 'facts' }, ...items.map(i => el('li', { text: i }))) : null, actions)
}

async function showNumbers(numbers, source) {
  const seen = new Set()
  for (const n of numbers) {
    if (seen.has(n)) continue
    seen.add(n)
    const v = await api(`/api/verify/v1/${encodeURIComponent(n)}`).catch(e => (status(e.message), null))
    if (v?.credential) $('results').append(card(v, source))
  }
  return seen.size
}

async function showName(name, postcode, source) {
  const found = await api(`/api/verify/v1/find?name=${encodeURIComponent(name)}${postcode ? `&postcode=${encodeURIComponent(postcode)}` : ''}`).catch(e => (status(e.message), null))
  if (found?.number) return showNumbers([found.number], source)
  if (found?.candidates?.length) {
    $('results').append(
      el(
        'li',
        { class: 'card' },
        el('h2', { text: `Which “${name}”?` }),
        el('p', { class: 'muted small', text: 'No company number on the page, and no exact match. Pick the right company:' }),
        ...found.candidates.map(c =>
          el('button', {
            type: 'button',
            class: 'pick',
            text: `${c.name} · ${c.number}${c.area ? ` · ${c.area}` : ''}`,
            onclick: async () => {
              $('results').textContent = ''
              await showNumbers([c.number], source)
            },
          }),
        ),
      ),
    )
    return 1
  }
  return 0
}

async function checkTab(tabId) {
  $('results').textContent = ''
  status('Reading the page…')
  let page
  try {
    const [{ result }] = await chrome.scripting.executeScript({ target: { tabId }, func: hobwellReadPage })
    page = result
  } catch {
    status('')
    $('page-host').textContent = 'Click the Hobwell icon in the toolbar while you’re on the contractor’s page, and it will be checked.'
    return
  }
  lastUrl = page.url
  $('page-host').textContent = page.host
  status('Checking…')
  const numbers = [...page.numbers, ...page.businesses.map(b => b.number).filter(Boolean)].map(normalise).filter(n => n && !OWN_NUMBERS.has(n))
  let shown = await showNumbers(numbers.slice(0, 3), page.url)
  if (!shown) for (const b of page.businesses.slice(0, 2)) shown += await showName(b.name, b.postcode, page.url)
  if (!shown) {
    const name = page.title.split(/\s[|\-–—:]\s/)[0].trim()
    status(name ? `No company number on this page. Search for “${name}” below, or type its company number.` : 'No company number on this page. Type the company’s name or number below.')
    if (name) $('manual-input').value = name.slice(0, 120)
    return
  }
  status('')
}

async function activeTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
  return tab
}

$('check').addEventListener('click', async () => {
  const tab = await activeTab()
  if (tab?.id) checkTab(tab.id)
})

$('manual').addEventListener('submit', async e => {
  e.preventDefault()
  const q = $('manual-input').value.trim()
  if (!q) return
  $('results').textContent = ''
  status('Checking…')
  const number = normalise(q)
  const shown = number ? await showNumbers([number], lastUrl) : await showName(q, null, lastUrl)
  status(shown ? '' : 'Nothing found. Check the spelling, or use the company number from the bottom of their website or quote.')
})

chrome.runtime.onMessage.addListener(msg => {
  if (msg?.type === 'check-tab' && msg.tabId) checkTab(msg.tabId)
})

// "Check pages automatically": only with the person's go-ahead, and only for http(s) pages.
async function autoOn() {
  return chrome.permissions.contains(AUTO_ORIGINS)
}
$('auto').addEventListener('change', async e => {
  if (e.target.checked) e.target.checked = await chrome.permissions.request(AUTO_ORIGINS)
  else await chrome.permissions.remove(AUTO_ORIGINS)
})
chrome.tabs.onActivated.addListener(async ({ tabId }) => {
  if (await autoOn()) checkTab(tabId)
})
chrome.tabs.onUpdated.addListener(async (tabId, info, tab) => {
  if (info.status === 'complete' && tab.active && /^https?:/.test(tab.url || '') && (await autoOn())) checkTab(tabId)
})

;(async () => {
  $('auto').checked = await autoOn()
  const tab = await activeTab()
  if (tab?.id && /^https?:/.test(tab.url || '')) checkTab(tab.id)
})()

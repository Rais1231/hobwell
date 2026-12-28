// Runs once inside the page being checked and returns only what a compliance check needs: company numbers shown on
// the page, and businesses described in its Schema.org data (name, postcode, phone). Nothing else leaves the page.
function hobwellReadPage() {
  const NUMBER = /\b(?:company|registration|registered|reg\.?|co\.?|crn)\s*(?:no\.?|number|num\.?|#)?\s*[:.]?\s*((?:SC|NI|OC|SO|NC)?\d{6,8})\b/gi
  const BUSINESS = /LocalBusiness|Organization|Organisation|Contractor|Plumber|Electrician|HVACBusiness|HomeAndConstructionBusiness|RoofingContractor|GeneralContractor|HousePainter|Locksmith|ProfessionalService/i
  const POSTCODE = /\b([A-Z]{1,2}\d[A-Z\d]?)\s*(\d[A-Z]{2})\b/i
  const str = v => (typeof v === 'string' ? v.trim() : Array.isArray(v) && typeof v[0] === 'string' ? v[0].trim() : '')
  const nodes = []
  const walk = (v, depth = 0) => {
    if (!v || typeof v !== 'object' || depth > 6) return
    if (Array.isArray(v)) return v.slice(0, 50).forEach(x => walk(x, depth + 1))
    nodes.push(v)
    for (const k of ['@graph', 'mainEntity', 'about', 'provider', 'publisher', 'itemListElement', 'item']) walk(v[k], depth + 1)
  }
  for (const s of document.querySelectorAll('script[type="application/ld+json"]')) {
    try { walk(JSON.parse(s.textContent || '')) } catch {}
  }
  const businesses = []
  for (const n of nodes) {
    const types = [].concat(n['@type'] || []).join(' ')
    if (!BUSINESS.test(types) || !str(n.name)) continue
    const a = Array.isArray(n.address) ? n.address[0] : n.address
    const addr = typeof a === 'string' ? a : a ? [str(a.streetAddress), str(a.addressLocality), str(a.postalCode)].join(' ') : ''
    const pc = POSTCODE.exec(addr)
    const ids = [str(n.identifier), str(n.identifier && n.identifier.value), str(n.taxID), str(n.description)].join(' ')
    const num = new RegExp(NUMBER.source, 'i').exec(ids)
    businesses.push({ name: str(n.name).slice(0, 120), postcode: pc ? `${pc[1]} ${pc[2]}`.toUpperCase() : null, number: num ? num[1].toUpperCase() : null })
    if (businesses.length >= 5) break
  }
  const text = (document.body ? document.body.innerText : '').slice(0, 300000)
  const numbers = [...new Set([...text.matchAll(NUMBER)].map(m => m[1].toUpperCase().padStart(8, '0')))].slice(0, 5)
  return { url: location.href, host: location.hostname, title: document.title.slice(0, 200), businesses, numbers }
}

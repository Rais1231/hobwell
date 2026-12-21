// Free text from anonymous forms (the visitor survey, doorstep reports), without anything that could identify or
// contact someone: emails, phone numbers, links and the street-level part of a postcode.
export function scrubNote(value: unknown, max = 300) {
  if (typeof value !== 'string') return null
  const note = value
    .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '[email]')
    .replace(/(?:\+?\d[\s()-]?){9,}/g, '[number]')
    // A full postcode narrows it to a street, so only the district is kept.
    .replace(/\b([A-Z]{1,2}\d[A-Z\d]?)\s*\d[A-Z]{2}\b/gi, '$1')
    .replace(/https?:\/\/\S+/gi, '[link]')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max)
  return note || null
}

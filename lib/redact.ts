// Removes contact details from text shared before a match, so neither side can arrange the job around Hobwell.

const REMOVED = '[contact details removed]'

const PATTERNS: RegExp[] = [
  // Email addresses, including "name at domain dot com".
  /[A-Z0-9._%+-]+\s*(?:@|\(at\)|\[at\]|\sat\s)\s*[A-Z0-9.-]+\s*(?:\.|\(dot\)|\[dot\]|\sdot\s)\s*[A-Z]{2,}(?:\s*(?:\.|\sdot\s)\s*[A-Z]{2,})?/gi,
  // Web addresses and social handles.
  /\b(?:https?:\/\/|www\.)\S+/gi,
  /\b[A-Z0-9-]{2,}\.(?:co\.uk|org\.uk|com|uk|net|org|io|biz|info)\b(?:\/\S*)?/gi,
  /(?:^|\s)@[A-Z0-9_.]{3,}/gi,
  /\b(?:whats\s?app|insta(?:gram)?|facebook|fb|snap(?:chat)?|tiktok|telegram|signal)\b[:\s]*[A-Z0-9_.@+-]*/gi,
  // UK phone numbers, with any spacing, dashes or brackets, and +44 forms.
  /\+\s*4\s*4\s*(?:\(\s*0\s*\))?(?:[\s\-()]*\d){9,10}\b/g,
  /\b0(?:[\s\-()]*\d){9,10}\b/g,
  // Long runs of digits written out with spaces, like "0 7 7 0 0 ...".
  /\b(?:\d[\s.\-]{0,2}){10,}\b/g,
]

const NUMBER_WORDS = /\b(?:zero|oh|one|two|three|four|five|six|seven|eight|nine)(?:[\s,.-]+(?:zero|oh|one|two|three|four|five|six|seven|eight|nine)){6,}\b/gi

/** The text with contact details replaced, and whether anything was removed. */
export function redactContacts(text: string): { text: string; removed: boolean } {
  let out = text
  for (const pattern of [...PATTERNS, NUMBER_WORDS]) out = out.replace(pattern, match => (match.startsWith(' ') ? ' ' : '') + REMOVED)
  return { text: out, removed: out !== text }
}

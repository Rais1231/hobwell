import 'server-only'

// What a quote or invoice PDF says about itself: the program that made it (Xero, QuickBooks, Sage and other
// invoicing tools write their name into the file) and whether it was changed after it was first made. A fake invoice
// is usually a real one with the bank details edited, and editing leaves traces: an editing program's name, a
// modified date after the creation date, or extra "saved again" sections at the end of the file.
//
// These are signs, not proof: the fields can be faked, and some edits are innocent. So the reply only ever says
// "check the bank details by phone", never "this is fake".

const INVOICING = /xero|quickbooks|intuit|sage|freeagent|tradify|servicem8|fergus|jobber|powered ?now|zoho|kashflow|quickfile|wave|invoice ?ninja|clearbooks|freshbooks/i
const EDITORS = /ilovepdf|smallpdf|sejda|pdfescape|pdf-xchange|foxit (phantom|editor|pdf editor)|pdffiller|dochub|pdfelement|wondershare|nitro|soda pdf|pdf candy|adobe acrobat (pro|standard|dc)|acrobat pro/i

// madeBy: a business name in the file's Author or Company field (Word and Excel fill these in from the account that
// made the file), so a quote can be compared with the company it claims to be from.
export type PdfFacts = { madeWith: string | null; editedWith: string | null; savedAgain: boolean; modifiedAfter: boolean; madeBy?: string | null }

const pdfDate = (raw?: string) => {
  const m = /D:(\d{4})(\d{2})(\d{2})(\d{2})?(\d{2})?(\d{2})?/.exec(raw ?? '')
  return m ? Date.UTC(+m[1], +m[2] - 1, +m[3], +(m[4] ?? 0), +(m[5] ?? 0), +(m[6] ?? 0)) : null
}

export async function pdfFacts(bytes: Uint8Array): Promise<PdfFacts | null> {
  try {
    const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs')
    // pdf.js may take ownership of the buffer, so read the raw bytes first.
    const raw = Buffer.from(bytes).toString('latin1')
    const pdf = await pdfjs.getDocument({ data: new Uint8Array(bytes), isEvalSupported: false, disableFontFace: true, useSystemFonts: false }).promise
    const { info } = (await pdf.getMetadata()) as unknown as { info?: Record<string, string> }
    await pdf.destroy()
    const creator = String(info?.Creator ?? '')
    const producer = String(info?.Producer ?? '')
    const made = [creator, producer].find(v => INVOICING.test(v)) ?? null
    const edited = [producer, creator].find(v => EDITORS.test(v)) ?? null
    // A linearised ("fast web view") file legitimately has two %%EOF markers; more than that means it was saved again.
    const eofs = raw.match(/%%EOF/g)?.length ?? 0
    const linearised = /\/Linearized/.test(raw.slice(0, 2048))
    const created = pdfDate(info?.CreationDate)
    const modified = pdfDate(info?.ModDate)
    return {
      madeWith: made ? (INVOICING.exec(made)?.[0] ?? made).replace(/\b\w/g, c => c.toUpperCase()) : null,
      editedWith: edited ? (EDITORS.exec(edited)?.[0] ?? edited) : null,
      savedAgain: eofs > (linearised ? 2 : 1),
      modifiedAfter: Boolean(created && modified && modified - created > 10 * 60_000),
      madeBy: [info?.Company, info?.Author].map(v => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, 120)).find(v => /\b(ltd|limited|llp|plc)\b\.?/i.test(v)) ?? null,
    }
  } catch {
    return null
  }
}

/** Whether a PDF shows signs of being changed after it was made, worth a "check the bank details" warning. */
export const looksEdited = (f: PdfFacts | null) => Boolean(f && (f.editedWith || (f.madeWith && (f.savedAgain || f.modifiedAfter))))

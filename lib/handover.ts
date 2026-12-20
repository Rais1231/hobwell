import 'server-only'

// The "after the job" handover pack, emailed to the customer when they sign a job off (lib/signoffs.ts signOff):
// the certificates they should have for that kind of work, the guarantee end date, the signed receipt and when the
// next service is due. Worked out from the job's trade and title, so it's guidance, never a claim about the job.

type Doc = { name: string; why: string }
type Rule = { match: RegExp; docs: Doc[]; nextService?: { months: number; what: string } }

const RULES: Rule[] = [
  {
    match: /\bboiler|\bgas\b|\bhob\b|cooker|gas fire|\bflue\b/i,
    docs: [
      { name: 'Gas Safe certificate or Building Regulations compliance certificate', why: 'For a new or replacement boiler, the engineer registers it and you get a compliance certificate by post, usually within 30 days.' },
      { name: 'Benchmark checklist and manufacturer warranty registration', why: 'For a new boiler: check it’s filled in and the warranty is registered, or the warranty may not apply.' },
    ],
    nextService: { months: 12, what: 'Boiler or gas appliance service' },
  },
  {
    match: /\bconsumer unit|fuse ?box|\brewir|new circuit|\bsockets?\b|electric|\bev charger/i,
    docs: [
      { name: 'Electrical Installation Certificate or Minor Works Certificate', why: 'Every electrical job should come with one, showing the work was tested.' },
      { name: 'Building Regulations compliance certificate (Part P)', why: 'For notifiable work, such as a new consumer unit, a new circuit or work in a bathroom.' },
    ],
  },
  {
    match: /\bwindows?\b|\bdoors?\b|glazing|bi-?fold|patio door/i,
    docs: [{ name: 'FENSA or CERTASS certificate', why: 'For replacement windows and outside doors. You’ll need it when you sell your home.' }],
  },
  {
    match: /\bextension\b|\bloft\b|structural|knock(ed)? through|\bsteel beam|\brsj\b/i,
    docs: [
      { name: 'Building Regulations completion certificate', why: 'From building control or an approved inspector once the work passes its final inspection. Keep it: buyers’ solicitors ask for it.' },
      { name: 'Structural engineer’s calculations and drawings', why: 'Useful for any future work and when you sell.' },
    ],
  },
  {
    match: /\bwood ?burner|log ?burner|multi-?fuel|\bstove\b|chimney/i,
    docs: [{ name: 'HETAS certificate', why: 'For a new wood burner or stove, showing it was fitted safely.' }],
    nextService: { months: 12, what: 'Chimney sweep and stove service' },
  },
  {
    match: /air con|heat pump|\bhvac\b/i,
    docs: [{ name: 'Commissioning certificate and F-gas record', why: 'Shows the system was installed and filled with refrigerant by a certified engineer.' }],
    nextService: { months: 12, what: 'Air conditioning or heat pump service' },
  },
]

const day = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
function addMonths(iso: string, months: number) {
  const d = new Date(`${iso}T12:00:00Z`)
  d.setUTCMonth(d.getUTCMonth() + months)
  return d.toISOString().slice(0, 10)
}

export type Handover = { docs: Doc[]; guaranteeUntil: string | null; nextService: string | null }

export function handoverFor(job: { title: string; notes: string; tradeCategory: string | null; completedOn: string | null; warrantyMonths: number }): Handover {
  const text = [job.title, job.notes, job.tradeCategory ?? ''].join(' ')
  const matched = RULES.filter(r => r.match.test(text))
  const docs = matched.flatMap(r => r.docs)
  const service = matched.find(r => r.nextService)?.nextService
  const done = job.completedOn
  return {
    docs: docs.slice(0, 5),
    guaranteeUntil: done && job.warrantyMonths > 0 ? day(addMonths(done, job.warrantyMonths)) : null,
    nextService: done && service ? `${service.what}: due around ${day(addMonths(done, service.months))}` : null,
  }
}

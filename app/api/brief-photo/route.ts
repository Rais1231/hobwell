import { generateText, Output } from 'ai'
import { z } from 'zod'
import { countDaily } from '@/lib/daily-count'
import { clientIp, limited } from '@/lib/rate-limit'

// "Write it from a photo" on the job brief form: a homeowner adds one photo of the job, and a vision model drafts
// "What needs doing?" and "Scope & materials" for them to check and edit. It describes only what it can see, says
// "looks like" rather than diagnosing, and never guesses measurements, prices or anything personal. The photo is
// only used for this draft and isn't kept.
export const maxDuration = 30

const MODEL = 'anthropic/claude-sonnet-5.6'
const MAX_BYTES = 8 * 1024 * 1024
const TYPES = ['image/jpeg', 'image/png', 'image/webp']

const Draft = z.object({
  isHomeJob: z.boolean().describe('False if the photo does not show something in or around a home that a tradesperson could work on.'),
  job: z.string().max(600).describe('What needs doing, in one to three short sentences, as the homeowner would say it.'),
  details: z.string().max(600).describe('Useful things a tradesperson can see: what it is, materials, where it is, anything that looks damaged. Empty if nothing useful.'),
})

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })

export async function POST(req: Request) {
  if ((await limited(`brief-photo:${clientIp(req)}`, 6, 3600)) || (await limited('brief-photo:all', 400, 86_400))) return json({ error: 'rate-limited' }, 429)
  let file: File | null = null
  try {
    const form = await req.formData()
    const value = form.get('photo')
    file = value instanceof File ? value : null
  } catch {}
  if (!file || !TYPES.includes(file.type)) return json({ error: 'bad-type' }, 400)
  if (file.size > MAX_BYTES) return json({ error: 'too-big' }, 400)

  try {
    const { output } = await generateText({
      model: MODEL,
      output: Output.object({ schema: Draft }),
      system: [
        'You help a UK homeowner describe a job for local tradespeople, from one photo they took.',
        'Describe only what you can actually see, in plain British English, as the homeowner would write it ("The tap in the kitchen is dripping").',
        'Never state a cause or diagnosis as fact: say "looks like" or "may be". Never estimate measurements, quantities or prices.',
        'Never mention people, faces, names, addresses, number plates or anything personal in the photo.',
        'If the photo does not show something a tradesperson could work on, set isHomeJob to false and leave the text empty.',
      ].join(' '),
      messages: [{ role: 'user', content: [{ type: 'file', data: new Uint8Array(await file.arrayBuffer()), mediaType: file.type }, { type: 'text', text: 'Draft the job from this photo.' }] }],
      maxOutputTokens: 600,
    })
    await countDaily(output.isHomeJob ? 'photobrief:drafted' : 'photobrief:not-a-job')
    if (!output.isHomeJob) return json({ result: 'not-a-job' })
    return json({ result: 'ok', job: output.job.trim(), details: output.details.trim() })
  } catch (error) {
    console.warn('[brief-photo] failed:', error instanceof Error ? error.message : error)
    return json({ error: 'failed' }, 502)
  }
}

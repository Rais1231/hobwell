import 'server-only'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { escapeHtml } from '@/lib/page-template'
import { quoteJobs } from '@/lib/quote-check'

// The common jobs in public/hobwell/standard-briefs.js, for server-built pages: each links to /brief?start=<slug>,
// with the same typical price the job post and quote checker show.

type Starter = { slug: string; job?: string; service: string; title: string; range?: [number, number] }

let starters: Promise<(Starter & { range: [number, number] })[]> | null = null

export function standardBriefs() {
  starters ??= Promise.all([readFile(path.join(process.cwd(), 'public/hobwell/standard-briefs.js'), 'utf8'), quoteJobs()])
    .then(([text, jobs]) => {
      const list = JSON.parse(text.slice(text.indexOf('['), text.lastIndexOf(']') + 1)) as Starter[]
      return list
        .map(s => {
          const priced = s.job ? jobs.find(j => j.name === s.job) : undefined
          const range = priced ? ([priced.low, priced.high] as [number, number]) : s.range
          return range ? { ...s, range } : null
        })
        .filter((s): s is Starter & { range: [number, number] } => Boolean(s))
    })
    .catch(() => [])
  return starters
}

const pounds = (n: number) => `£${n.toLocaleString('en-GB')}`

/** "Start from a common job" links for one service, or nothing if it has none. */
export async function commonJobsHtml(service: string, heading = 'Start from a common job') {
  const jobs = (await standardBriefs()).filter(s => s.service === service)
  if (!jobs.length) return ''
  const links = jobs
    .map(s => `<li><a href="/brief?start=${encodeURIComponent(s.slug)}" class="inline-flex rounded-full border border-[#DDE2D5] bg-[#FFFFFF] px-3.5 py-2 text-sm text-[#244B3D] transition hover:border-[#929E73] hover:bg-[#F0F3E9]">${escapeHtml(s.title)} · ${pounds(s.range[0])}–${pounds(s.range[1])}</a></li>`)
    .join('')
  return `<div class="mt-6 flex flex-col gap-3"><p class="text-sm text-[#465245]">${escapeHtml(heading)}: the job post is written for you, and checked local professionals quote the real price.</p><ul class="flex flex-wrap gap-2">${links}</ul></div>`
}

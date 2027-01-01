import fs from 'node:fs'
import path from 'node:path'

// Keeps the homepage's "N common jobs" true: counts the jobs in public/hobwell/quote-jobs.js (the list the price
// check uses, parsed exactly as lib/quote-check.ts quoteJobs does) and writes the number into the marked element in
// public/hobwell/index.html. Runs in the build (npm run hobwell:assets), so every deploy shows the real count.
// Fails the build rather than publish a wrong number if the list can't be read.

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..')
const jobsFile = path.join(root, 'public/hobwell/quote-jobs.js')
const homeFile = path.join(root, 'public/hobwell/index.html')

const jobs = fs.readFileSync(jobsFile, 'utf8')
const count = [...jobs.matchAll(/\['([^']+)',\s*(\d+),\s*(\d+),\s*'([a-z]+)'(?:,\s*'(https:\/\/[^']+)')?\]/g)].length
if (count < 10) throw new Error(`sync-job-count: only ${count} jobs read from quote-jobs.js; refusing to update the homepage`)

const marker = /(<strong data-job-count>)\d+( common jobs<\/strong>)/
const home = fs.readFileSync(homeFile, 'utf8')
if (!marker.test(home)) throw new Error('sync-job-count: the data-job-count marker is missing from index.html')
const next = home.replace(marker, `$1${count}$2`)
if (next !== home) fs.writeFileSync(homeFile, next)
console.log(`sync-job-count: homepage shows ${count} common jobs`)

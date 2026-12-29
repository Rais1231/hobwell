import 'server-only'
import { createCms } from 'v0-cms'
import config from '@/v0-cms.config'

export const cms = createCms({ config })

/** Published "What’s new" entries, newest first. Drafts never reach the public page. */
export async function publishedUpdates() {
  const all = await cms.getEntries('updates')
  return all.filter(u => u.data.status === 'published').sort((a, b) => (b.data.date ?? '').localeCompare(a.data.date ?? ''))
}

/** Published guides, newest first. Drafts never reach a public page or the sitemap. */
export async function publishedGuides() {
  const all = await cms.getEntries('guides')
  return all.filter(g => g.data.status === 'published').sort((a, b) => (b.data.date ?? '').localeCompare(a.data.date ?? ''))
}

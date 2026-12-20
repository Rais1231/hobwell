import 'server-only'
import { createCms } from 'v0-cms'
import config from '@/v0-cms.config'

export const cms = createCms({ config })

/** Published guides, newest first. Drafts never reach a public page or the sitemap. */
export async function publishedGuides() {
  const all = await cms.getEntries('guides')
  return all.filter(g => g.data.status === 'published').sort((a, b) => (b.data.date ?? '').localeCompare(a.data.date ?? ''))
}

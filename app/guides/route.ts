import { htmlResponse, loadTemplate } from '@/lib/page-template'
import { guideListHtml } from '@/lib/pages/guides'

const SLOT = /<!-- cms-guides:[^>]*-->/

export async function GET() {
  const [template, list] = await Promise.all([
    loadTemplate('guides'),
    guideListHtml().catch(error => {
      console.error('[guides] list unavailable', error instanceof Error ? error.message : '')
      return ''
    }),
  ])
  return htmlResponse(template.replace(SLOT, () => list))
}

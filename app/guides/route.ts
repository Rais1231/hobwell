import { siteOrigin } from '@/lib/check/public-report'
import { publishedGuides } from '@/lib/cms'
import { htmlResponse, loadTemplate, safeJson } from '@/lib/page-template'
import { guideListHtml } from '@/lib/pages/guides'

const SLOT = /<!-- cms-guides:[^>]*-->/

/** Breadcrumbs and the list of guides for search engines, from the same CMS content as the page. */
async function structuredData(origin: string) {
  const guides = await publishedGuides()
  const url = `${origin}/guides`
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${origin}/` },
        { '@type': 'ListItem', position: 2, name: 'Guides', item: url },
      ],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: 'Guides for a job done well',
      url,
      publisher: { '@type': 'Organization', name: 'Hobwell', url: origin },
      mainEntity: {
        '@type': 'ItemList',
        itemListElement: guides.map((g, i) => ({ '@type': 'ListItem', position: i + 1, name: g.data.title, url: `${origin}/guides/${g.slug}` })),
      },
    },
  ]
}

export async function GET(req: Request) {
  const origin = siteOrigin(req)
  const [template, list, ld] = await Promise.all([
    loadTemplate('guides'),
    guideListHtml().catch(error => {
      console.error('[guides] list unavailable', error instanceof Error ? error.message : '')
      return ''
    }),
    structuredData(origin).catch(() => []),
  ])
  const scripts = ld.map(item => `    <script type="application/ld+json">${safeJson(item)}</script>\n`).join('')
  return htmlResponse(template.replace(SLOT, () => list).replace('</head>', () => `${scripts}  </head>`))
}

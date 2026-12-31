import { htmlResponse } from '@/lib/page-template'
import { buildingRegsNewBody, buildingRegsNewScript } from '@/lib/pages/building-regs'
import { newToolPage, toolHero } from '@/lib/pages/tool-shell'

// New design since 31 Dec 2026. Rollback: buildingRegsBody + toolPage (lib/pages/micro-tools).
export function GET() {
  const hero = toolHero('Free tool · England', 'Do I need building regulations approval?', 'Pick the job to see whether building regulations apply, who must or should do the work, and any planning catch. Takes under a minute, no account needed.')
  return htmlResponse(
    newToolPage(
      {
        slug: 'building-regs',
        name: 'Building regulations checker',
        title: 'Do I need Building Regulations approval? Free checker for England | Hobwell',
        description: 'Check whether a home job needs Building Regulations approval, a Gas Safe engineer or a registered electrician, and any planning catch. Boilers, electrics, windows, extensions, lofts and more. Free.',
      },
      hero + buildingRegsNewBody(),
      buildingRegsNewScript(),
    ),
  )
}

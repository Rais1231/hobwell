import { handleUpload, type HandleUploadBody } from '@vercel/blob/client'
import { isTrustedAppOrigin } from '@/lib/auth-origin'
import { getUserId } from '@/lib/auth'
import { ALLOWED_TYPES, MAX_BYTES, MAX_FILES, mediaCount, ownOpenBrief, recordUpload, refOfPath } from '@/lib/job-media'
import { limited } from '@/lib/rate-limit'

// Issues a one-off token so the browser can upload a photo or video straight to the private Blob store (videos are
// too big to pass through a server function), and records the file once Blob says it's done. Only the brief's own
// customer, from the site itself, for their own open brief, within its file limit.
export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as HandleUploadBody | null
  if (!body) return Response.json({ error: 'bad-request' }, { status: 400 })

  try {
    const result = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async pathname => {
        const userId = await getUserId(request)
        if (!userId) throw new Error('signed-out')
        if (!(await isTrustedAppOrigin(request))) throw new Error('forbidden')
        if (await limited(`brief-media:${userId}`, 30, 3600)) throw new Error('rate-limited')
        const ref = refOfPath(pathname)
        const brief = ref ? await ownOpenBrief(userId, ref) : null
        if (!brief) throw new Error('not-your-brief')
        if ((await mediaCount(brief.id)) >= MAX_FILES) throw new Error('too-many')
        return {
          allowedContentTypes: ALLOWED_TYPES,
          maximumSizeInBytes: MAX_BYTES,
          addRandomSuffix: true,
          // Identity comes from the session, never from the browser's clientPayload.
          tokenPayload: JSON.stringify({ briefId: brief.id, ref: brief.ref }),
        }
      },
      onUploadCompleted: async ({ blob, tokenPayload }) => {
        const brief = JSON.parse(tokenPayload ?? '{}') as { briefId?: number; ref?: string }
        if (typeof brief.briefId === 'number' && typeof brief.ref === 'string') await recordUpload({ id: brief.briefId, ref: brief.ref }, blob.pathname)
      },
    })
    return Response.json(result)
  } catch (error) {
    const reason = error instanceof Error ? error.message : 'failed'
    const status = reason === 'signed-out' ? 401 : reason === 'forbidden' || reason === 'not-your-brief' ? 403 : reason === 'rate-limited' ? 429 : 400
    return Response.json({ error: reason }, { status })
  }
}

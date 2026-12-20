// Bundled into public/hobwell/vendor/blob-upload.js by scripts/build-hobwell-assets.mjs, for the static brief page.
// Uploads a file straight to the private Blob store, using a token from /api/briefs/media/upload.
import { upload } from '@vercel/blob/client'

window.hobwellUpload = (pathname, file, onProgress) =>
  upload(pathname, file, {
    access: 'private',
    handleUploadUrl: '/api/briefs/media/upload',
    contentType: file.type,
    multipart: file.size > 8 * 1024 * 1024,
    onUploadProgress: onProgress ? e => onProgress(e.percentage) : undefined,
  })

export interface CapturedPhoto {
  /** Downscaled ~1024px JPEG */
  blob: Blob
  /** ~256px JPEG */
  thumbnail: Blob
}

const MAX_FULL = 1024
const MAX_THUMB = 256
const JPEG_QUALITY = 0.82

/** Downscales any image blob to a full-size JPEG (~1024px) plus a thumbnail (~256px). */
export async function processImage(source: Blob): Promise<CapturedPhoto> {
  const bitmap = await createImageBitmap(source)
  try {
    const [blob, thumbnail] = await Promise.all([
      drawScaled(bitmap, MAX_FULL),
      drawScaled(bitmap, MAX_THUMB),
    ])
    return { blob, thumbnail }
  } finally {
    bitmap.close()
  }
}

async function drawScaled(bitmap: ImageBitmap, maxDim: number): Promise<Blob> {
  const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height))
  const w = Math.max(1, Math.round(bitmap.width * scale))
  const h = Math.max(1, Math.round(bitmap.height * scale))
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas 2D context unavailable')
  ctx.drawImage(bitmap, 0, 0, w, h)
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Image encoding failed'))),
      'image/jpeg',
      JPEG_QUALITY,
    ),
  )
}

import { useEffect, useRef, useState } from 'react'
import { processImage, type CapturedPhoto } from '../lib/images'

interface Props {
  onPhoto: (photo: CapturedPhoto) => void
}

export default function PhotoCapture({ onPhoto }: Props) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [webcam, setWebcam] = useState(false)

  async function handleBlob(source: Blob | null | undefined) {
    if (!source) return
    if (source instanceof File && !source.type.startsWith('image/')) {
      setError('Please choose an image file.')
      return
    }
    setBusy(true)
    setError('')
    try {
      onPhoto(await processImage(source))
    } catch {
      setError('Could not process that image.')
    } finally {
      setBusy(false)
    }
  }

  if (webcam) {
    return (
      <WebcamPanel
        onCapture={(jpeg) => {
          setWebcam(false)
          void handleBlob(jpeg)
        }}
        onCancel={() => setWebcam(false)}
      />
    )
  }

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault()
        setDragging(true)
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault()
        setDragging(false)
        void handleBlob(e.dataTransfer.files?.[0])
      }}
      className={`rounded-lg border-2 border-dashed p-4 text-center text-sm ${
        dragging
          ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950'
          : 'border-zinc-300 dark:border-zinc-700'
      }`}
    >
      <p className="text-zinc-500">{busy ? 'Processing photo…' : 'Drag a meal photo here, or'}</p>
      <div className="mt-2 flex justify-center gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={() => fileRef.current?.click()}
          className="rounded-lg bg-zinc-100 px-3 py-1.5 font-medium hover:bg-zinc-200 disabled:opacity-50 dark:bg-zinc-800 dark:hover:bg-zinc-700"
        >
          Choose file
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => setWebcam(true)}
          className="rounded-lg bg-zinc-100 px-3 py-1.5 font-medium hover:bg-zinc-200 disabled:opacity-50 dark:bg-zinc-800 dark:hover:bg-zinc-700"
        >
          Use webcam
        </button>
      </div>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          void handleBlob(e.target.files?.[0])
          e.target.value = ''
        }}
      />
      {error && <p className="mt-2 text-red-600">{error}</p>}
    </div>
  )
}

function WebcamPanel({
  onCapture,
  onCancel,
}: {
  onCapture: (jpeg: Blob) => void
  onCancel: () => void
}) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let stream: MediaStream | undefined
    let cancelled = false
    navigator.mediaDevices
      .getUserMedia({ video: true })
      .then((s) => {
        if (cancelled) {
          s.getTracks().forEach((t) => t.stop())
          return
        }
        stream = s
        if (videoRef.current) videoRef.current.srcObject = s
      })
      .catch(() => setError('Camera unavailable or permission denied.'))
    return () => {
      cancelled = true
      stream?.getTracks().forEach((t) => t.stop())
    }
  }, [])

  function capture() {
    const video = videoRef.current
    if (!video || !video.videoWidth) return
    const canvas = document.createElement('canvas')
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.drawImage(video, 0, 0)
    canvas.toBlob(
      (b) => {
        if (b) onCapture(b)
      },
      'image/jpeg',
      0.92,
    )
  }

  return (
    <div className="rounded-lg border border-zinc-300 p-3 dark:border-zinc-700">
      {error ? (
        <p className="text-sm text-red-600">{error}</p>
      ) : (
        <video ref={videoRef} autoPlay playsInline muted className="max-h-64 w-full rounded-lg bg-black" />
      )}
      <div className="mt-2 flex gap-2">
        {!error && (
          <button
            type="button"
            onClick={capture}
            className="rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-emerald-700"
          >
            Capture
          </button>
        )}
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg px-3 py-1.5 text-sm text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
        >
          Cancel
        </button>
      </div>
    </div>
  )
}

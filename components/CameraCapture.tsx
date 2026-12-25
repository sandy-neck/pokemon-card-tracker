'use client'

import { useEffect, useRef, useState } from 'react'
import { CameraIcon } from '@/components/Icons'

interface Props {
  /** `photo` is cropped to the on-screen guide; `base64` is the whole frame for the AI. */
  onCapture: (photo: Blob, base64: string) => void
}

const GUIDE_WIDTH = 0.68
const CARD_RATIO = 7 / 5
const CROP_MARGIN = 1.06

export default function CameraCapture({ onCapture }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const [streaming, setStreaming] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const mountedRef = useRef(false)

  useEffect(() => {
    mountedRef.current = true
    startCamera()
    return () => {
      mountedRef.current = false
      stopCamera()
    }
  }, [])

  async function startCamera() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } },
      })
      if (!mountedRef.current) {
        stream.getTracks().forEach((t) => t.stop())
        return
      }
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        setStreaming(true)
        setError(null)
      }
    } catch (e) {
      const noCamera = !(e instanceof DOMException) || e.name === 'NotFoundError' || e.name === 'OverconstrainedError'
      setError(
        noCamera
          ? 'No camera on this device. Choose a photo of your card instead.'
          : 'The camera is blocked. Allow it in your browser settings, or choose a photo of your card instead.'
      )
    }
  }

  function stopCamera() {
    streamRef.current?.getTracks().forEach((t) => t.stop())
  }

  function capture() {
    const video = videoRef.current
    const canvas = canvasRef.current
    if (!video || !canvas) return

    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    canvas.getContext('2d')?.drawImage(video, 0, 0)

    const base64 = canvas.toDataURL('image/jpeg', 0.85).split(',')[1]

    // The preview is object-fit: cover, so map the guide from screen pixels to frame pixels.
    const scale = Math.max(video.clientWidth / video.videoWidth, video.clientHeight / video.videoHeight)
    const cropW = Math.min(video.videoWidth, (video.clientWidth * GUIDE_WIDTH * CROP_MARGIN) / scale)
    const cropH = Math.min(video.videoHeight, cropW * CARD_RATIO)
    canvas.width = cropW
    canvas.height = cropH
    canvas.getContext('2d')?.drawImage(
      video, (video.videoWidth - cropW) / 2, (video.videoHeight - cropH) / 2, cropW, cropH, 0, 0, cropW, cropH
    )

    canvas.toBlob(
      (blob) => {
        if (!blob) return
        stopCamera()
        onCapture(blob, base64)
      },
      'image/jpeg',
      0.85
    )
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-64 bg-zinc-900 rounded-2xl border border-zinc-800 p-6 text-center">
        <CameraIcon className="w-10 h-10 mb-4 text-zinc-500" />
        <p className="text-zinc-400 text-sm mb-4">{error}</p>
        <button
          onClick={() => { setError(null); startCamera() }}
          className="text-amber-400 font-medium px-5 py-2 text-sm"
        >
          Try camera again
        </button>
      </div>
    )
  }

  return (
    <div className="relative rounded-2xl overflow-hidden bg-zinc-900">
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        className="w-full"
        style={{ height: '62vh', objectFit: 'cover' }}
      />
      <canvas ref={canvasRef} className="hidden" />

      {/* Card outline guide overlay */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div
          className="border-2 border-amber-400/70 rounded-xl"
          style={{ width: `${GUIDE_WIDTH * 100}%`, aspectRatio: '5/7' }}
        />
      </div>

      {streaming && (
        <button
          onClick={capture}
          aria-label="Capture photo"
          className="absolute bottom-5 left-1/2 -translate-x-1/2 w-16 h-16 rounded-full bg-white border-4 border-amber-400 shadow-lg active:scale-95 transition-transform"
        />
      )}
    </div>
  )
}

import { useEffect, useRef } from 'react'

/**
 * Requests the rear (or default) camera, attaches the stream to a <video> element,
 * and reports the display dimensions back to the parent via onReady(videoRef, w, h).
 *
 * Props:
 *   onReady(videoRef, width, height) — called once the video starts playing
 *   className — optional CSS class for the <video> element
 */
export default function VideoCapture({ onReady, className }) {
  const videoRef = useRef(null)

  useEffect(() => {
    let stream = null

    async function startCamera() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment', width: { ideal: 640 }, height: { ideal: 480 } },
          audio: false,
        })
        const video = videoRef.current
        if (!video) return
        video.srcObject = stream
        video.onloadedmetadata = () => {
          video.play()
        }
        video.onplaying = () => {
          if (onReady) {
            onReady(videoRef, video.videoWidth, video.videoHeight)
          }
        }
      } catch (err) {
        console.error('[VideoCapture] Camera access error:', err)
      }
    }

    startCamera()

    return () => {
      if (stream) {
        stream.getTracks().forEach((track) => track.stop())
      }
      if (videoRef.current) {
        videoRef.current.srcObject = null
      }
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <video
      ref={videoRef}
      className={className}
      autoPlay
      muted
      playsInline
    />
  )
}

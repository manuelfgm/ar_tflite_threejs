import { useEffect, useRef } from 'react'
import * as bodySegmentation from '@tensorflow-models/body-segmentation'
import { MASK_COLOR } from '../constants'

/**
 * Renders the body-segmentation mask as a transparent 2D overlay on top of the
 * video, tinting the detected person's silhouette (with contour) instead of a
 * bounding box/cube — a pixel-accurate outline of the actual shape.
 *
 * Props:
 *   segmentation — single `Segmentation` result from `segmentPeople`, or null
 *   videoWidth   — intrinsic width of the video stream (pixels)
 *   videoHeight  — intrinsic height of the video stream (pixels)
 *   className    — optional CSS class for the canvas element
 */
export default function ARScene({ segmentation, videoWidth, videoHeight, className }) {
  const canvasRef = useRef(null)

  // Keep the canvas backing store in sync with the video's intrinsic size
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !videoWidth || !videoHeight) return
    canvas.width = videoWidth
    canvas.height = videoHeight
  }, [videoWidth, videoHeight])

  // Paint (or clear) the mask whenever a new segmentation result arrives
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !videoWidth || !videoHeight) return
    const ctx = canvas.getContext('2d')
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    if (!segmentation) return

    let cancelled = false
    bodySegmentation
      .toBinaryMask(
        segmentation,
        MASK_COLOR,                   // foreground tint
        { r: 0, g: 0, b: 0, a: 0 },    // background — fully transparent
        true,                          // drawContour — outline the silhouette
      )
      .then((mask) => {
        if (!cancelled) ctx.putImageData(mask, 0, 0)
      })
      .catch((err) => console.warn('[ARScene] mask render error:', err))

    return () => {
      cancelled = true
    }
  }, [segmentation, videoWidth, videoHeight])

  return <canvas ref={canvasRef} className={className} />
}

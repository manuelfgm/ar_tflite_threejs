import { useEffect, useRef } from 'react'

/**
 * Renders the semantic-segmentation result as a transparent 2D overlay on top
 * of the video: each pixel is tinted with its Cityscapes class color, giving a
 * pixel-accurate outline of every detected class (road, car, person, etc.).
 *
 * Props:
 *   imageData  — RGBA ImageData from useSemanticSegmentation, or null
 *   videoWidth  — intrinsic width of the video stream (pixels)
 *   videoHeight — intrinsic height of the video stream (pixels)
 *   className   — optional CSS class for the canvas element
 */
export default function ARScene({ imageData, videoWidth, videoHeight, className }) {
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
    if (imageData) ctx.putImageData(imageData, 0, 0)
  }, [imageData, videoWidth, videoHeight])

  return <canvas ref={canvasRef} className={className} />
}

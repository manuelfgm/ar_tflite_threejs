import { useEffect, useRef, useState } from 'react'
import * as tf from '@tensorflow/tfjs'
import * as bodySegmentation from '@tensorflow-models/body-segmentation'
import { SEGMENTATION_INTERVAL_MS, SEGMENTATION_THRESHOLD } from '../constants'

/**
 * Loads the BodyPix body-segmentation model once and runs segmentation every
 * SEGMENTATION_INTERVAL_MS ms against the provided videoRef.
 *
 * Returns: the single `Segmentation` result from `segmentPeople` (or null while
 * no person is detected / model not ready yet). See `@tensorflow-models/body-segmentation`
 * for the shape of this object (it exposes a `.mask` used to render the pixel mask).
 *
 * @param {React.RefObject<HTMLVideoElement>} videoRef
 * @param {boolean} enabled — set to false to skip segmentation (e.g. video not ready)
 */
export default function useBodySegmentation(videoRef, enabled) {
  const [segmentation, setSegmentation] = useState(null)
  const segmenterRef = useRef(null)
  const intervalRef = useRef(null)

  // Load model on mount
  useEffect(() => {
    let cancelled = false

    async function loadModel() {
      await tf.ready()
      const segmenter = await bodySegmentation.createSegmenter(
        bodySegmentation.SupportedModels.BodyPix,
        { architecture: 'MobileNetV1', outputStride: 16, multiplier: 0.75, quantBytes: 2 },
      )
      if (!cancelled) {
        segmenterRef.current = segmenter
        console.info('[useBodySegmentation] Model loaded. tf.memory:', tf.memory())
      }
    }

    loadModel().catch((err) => console.error('[useBodySegmentation] Load error:', err))

    return () => {
      cancelled = true
      segmenterRef.current = null
      tf.disposeVariables()
    }
  }, [])

  // Start / stop segmentation loop when enabled changes or model becomes ready
  useEffect(() => {
    function startLoop() {
      intervalRef.current = setInterval(async () => {
        const video = videoRef.current
        const segmenter = segmenterRef.current
        if (!segmenter || !video || video.readyState < 2 || video.paused) return

        try {
          const people = await segmenter.segmentPeople(video, {
            multiSegmentation: false,
            segmentBodyParts: false,
            segmentationThreshold: SEGMENTATION_THRESHOLD,
          })
          setSegmentation(people[0] ?? null)
        } catch (err) {
          console.warn('[useBodySegmentation] segment error:', err)
        }
      }, SEGMENTATION_INTERVAL_MS)
    }

    function stopLoop() {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
        intervalRef.current = null
      }
    }

    if (enabled) {
      // Wait briefly for model to be ready before starting the loop
      const readyCheck = setInterval(() => {
        if (segmenterRef.current) {
          clearInterval(readyCheck)
          startLoop()
        }
      }, 200)
      return () => {
        clearInterval(readyCheck)
        stopLoop()
      }
    } else {
      stopLoop()
      setSegmentation(null)
    }
  }, [enabled, videoRef])

  return segmentation
}

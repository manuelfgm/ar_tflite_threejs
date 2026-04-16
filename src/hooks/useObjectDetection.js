import { useEffect, useRef, useState } from 'react'
import * as tf from '@tensorflow/tfjs'
import * as cocoSsd from '@tensorflow-models/coco-ssd'
import {
  TARGET_CLASSES,
  DETECTION_INTERVAL_MS,
  MAX_DETECTIONS,
  MIN_SCORE,
} from '../constants'

/**
 * Loads COCO-SSD once and runs detection every DETECTION_INTERVAL_MS ms
 * against the provided videoRef.
 *
 * Returns: detections[] — array of { bbox: [x, y, w, h], class: string, score: number }
 * filtered to TARGET_CLASSES only.
 *
 * @param {React.RefObject<HTMLVideoElement>} videoRef
 * @param {boolean} enabled — set to false to skip detection (e.g. video not ready)
 */
export default function useObjectDetection(videoRef, enabled) {
  const [detections, setDetections] = useState([])
  const modelRef = useRef(null)
  const intervalRef = useRef(null)

  // Load model on mount
  useEffect(() => {
    let cancelled = false

    async function loadModel() {
      await tf.ready()
      const model = await cocoSsd.load({ base: 'lite_mobilenet_v2' })
      if (!cancelled) {
        modelRef.current = model
        console.info('[useObjectDetection] Model loaded. tf.memory:', tf.memory())
      }
    }

    loadModel().catch((err) => console.error('[useObjectDetection] Load error:', err))

    return () => {
      cancelled = true
      if (modelRef.current) {
        // cocoSsd does not expose a dispose() but underlying tf model can be released
        modelRef.current = null
      }
      tf.disposeVariables()
    }
  }, [])

  // Start / stop detection loop when enabled changes or model becomes ready
  useEffect(() => {
    function startLoop() {
      intervalRef.current = setInterval(async () => {
        const video = videoRef.current
        const model = modelRef.current
        if (!model || !video || video.readyState < 2 || video.paused) return

        try {
          const raw = await model.detect(video, MAX_DETECTIONS, MIN_SCORE)
          const filtered = raw.filter((d) => TARGET_CLASSES.includes(d.class))
          setDetections(filtered)
        } catch (err) {
          console.warn('[useObjectDetection] detect error:', err)
        }
      }, DETECTION_INTERVAL_MS)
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
        if (modelRef.current) {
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
    }
  }, [enabled, videoRef])

  return detections
}

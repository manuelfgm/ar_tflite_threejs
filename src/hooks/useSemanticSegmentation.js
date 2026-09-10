import { useEffect, useRef, useState } from 'react'
import * as tf from '@tensorflow/tfjs'
import '@tensorflow/tfjs-backend-cpu'
// Import the flat pre-bundled ESM file directly — the package's default entry
// pulls in a "tflite_task_library_client" module that Rollup can't resolve.
import * as tflite from '@tensorflow/tfjs-tflite/dist/tf-tflite.fesm.js'
import {
  MODEL_INPUT_SIZE,
  NORMALIZE_INPUT,
  SEGMENTATION_INTERVAL_MS,
  MASK_OPACITY,
  CITYSCAPES_CLASSES,
  CITYSCAPES_COLORS,
} from '../constants'

tflite.setWasmPath('https://cdn.jsdelivr.net/npm/@tensorflow/tfjs-tflite@0.0.1-alpha.10/dist/')

/**
 * Loads a user-provided .tflite model (selected from the visitor's own device,
 * never bundled with the app) and runs semantic segmentation every
 * SEGMENTATION_INTERVAL_MS ms against videoRef, detecting every class the
 * model was trained on (not just one target class).
 *
 * Returns: { imageData, classes, modelStatus, error } where:
 *   imageData   — RGBA ImageData (same size as the video), or null before a model is loaded
 *   classes     — array of class names currently visible in the frame
 *   modelStatus — 'idle' | 'loading' | 'ready' | 'error'
 *   error       — error message when modelStatus === 'error'
 *
 * @param {React.RefObject<HTMLVideoElement>} videoRef
 * @param {boolean} enabled
 * @param {number} videoWidth
 * @param {number} videoHeight
 * @param {File|null} modelFile — .tflite file selected by the user via <input type="file">
 */
export default function useSemanticSegmentation(videoRef, enabled, videoWidth, videoHeight, modelFile) {
  const [result, setResult] = useState(null)
  const [modelStatus, setModelStatus] = useState('idle')
  const [error, setError] = useState(null)
  const modelRef = useRef(null)
  const intervalRef = useRef(null)
  const busyRef = useRef(false)

  // (Re)load the model whenever the user picks a new file
  useEffect(() => {
    let cancelled = false
    modelRef.current = null
    setResult(null)

    if (!modelFile) {
      setModelStatus('idle')
      return
    }

    async function loadModel() {
      setModelStatus('loading')
      setError(null)
      await tf.ready()
      const buffer = await modelFile.arrayBuffer()
      const model = await tflite.loadTFLiteModel(buffer)
      if (!cancelled) {
        modelRef.current = model
        setModelStatus('ready')
        console.info('[useSemanticSegmentation] Model loaded. tf.memory:', tf.memory())
      }
    }

    loadModel().catch((err) => {
      console.error('[useSemanticSegmentation] Load error:', err)
      if (!cancelled) {
        setModelStatus('error')
        setError(err.message ?? String(err))
      }
    })

    return () => {
      cancelled = true
      modelRef.current = null
      tf.disposeVariables()
    }
  }, [modelFile])

  // Start / stop segmentation loop
  useEffect(() => {
    function runInference() {
      const video = videoRef.current
      const model = modelRef.current
      if (!model || !video || video.readyState < 2 || video.paused || busyRef.current) return
      if (!videoWidth || !videoHeight) return

      busyRef.current = true

      let classMap
      try {
        const input = tf.tidy(() => {
          const frame = tf.browser.fromPixels(video)
          const resized = tf.image.resizeBilinear(frame, [MODEL_INPUT_SIZE, MODEL_INPUT_SIZE])
          return NORMALIZE_INPUT(resized.toFloat()).expandDims(0)
        })

        const output = model.predict(input)
        input.dispose()

        classMap = tf.tidy(() => {
          const withoutBatch = output.squeeze([0]) // [H, W] or [H, W, numClasses]
          const perPixelClass = withoutBatch.shape.length === 3
            ? withoutBatch.argMax(-1)
            : withoutBatch
          return tf.image
            .resizeNearestNeighbor(perPixelClass.expandDims(-1), [videoHeight, videoWidth])
            .squeeze()
        })
        output.dispose()

        classMap.data().then((classIds) => {
          classMap.dispose()

          const rgba = new Uint8ClampedArray(videoWidth * videoHeight * 4)
          const alpha = Math.round(MASK_OPACITY * 255)
          const seen = new Set()

          for (let i = 0; i < classIds.length; i++) {
            const cls = classIds[i]
            seen.add(cls)
            const color = CITYSCAPES_COLORS[cls] ?? [0, 0, 0]
            const o = i * 4
            rgba[o] = color[0]
            rgba[o + 1] = color[1]
            rgba[o + 2] = color[2]
            rgba[o + 3] = alpha
          }

          const imageData = new ImageData(rgba, videoWidth, videoHeight)
          const classes = [...seen].sort((a, b) => a - b).map((i) => CITYSCAPES_CLASSES[i] ?? `class ${i}`)
          setResult({ imageData, classes })
          busyRef.current = false
        })
      } catch (err) {
        console.warn('[useSemanticSegmentation] inference error:', err)
        classMap?.dispose()
        busyRef.current = false
      }
    }

    function stopLoop() {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
        intervalRef.current = null
      }
    }

    if (enabled) {
      const readyCheck = setInterval(() => {
        if (modelRef.current) {
          clearInterval(readyCheck)
          intervalRef.current = setInterval(runInference, SEGMENTATION_INTERVAL_MS)
        }
      }, 200)
      return () => {
        clearInterval(readyCheck)
        stopLoop()
      }
    } else {
      stopLoop()
      setResult(null)
    }
  }, [enabled, videoRef, videoWidth, videoHeight])

  return { imageData: result?.imageData ?? null, classes: result?.classes ?? [], modelStatus, error }
}

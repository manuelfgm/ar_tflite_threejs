import { useState, useRef, useCallback } from 'react'
import VideoCapture from './components/VideoCapture'
import ARScene from './components/ARScene'
import useObjectDetection from './hooks/useObjectDetection'
import './App.css'

export default function App() {
  const videoRef = useRef(null)
  const [videoDimensions, setVideoDimensions] = useState({ width: 0, height: 0 })
  const [cameraReady, setCameraReady] = useState(false)

  const handleVideoReady = useCallback((ref, width, height) => {
    videoRef.current = ref.current
    setVideoDimensions({ width, height })
    setCameraReady(true)
  }, [])

  const detections = useObjectDetection(videoRef, cameraReady)

  return (
    <div className="ar-container" style={{ width: videoDimensions.width || '100vw', height: videoDimensions.height || '100vh' }}>
      <VideoCapture
        onReady={handleVideoReady}
        className="ar-video"
      />
      {cameraReady && (
        <ARScene
          detections={detections}
          videoWidth={videoDimensions.width}
          videoHeight={videoDimensions.height}
          className="ar-canvas"
        />
      )}
      <div className="ar-hud">
        {!cameraReady && <p className="ar-status">Iniciando cámara...</p>}
        {cameraReady && detections.length === 0 && (
          <p className="ar-status">Buscando pantallas (TV / laptop)…</p>
        )}
        {detections.map((d, i) => (
          <p key={i} className="ar-detection">
            {d.class} — {(d.score * 100).toFixed(0)}%
          </p>
        ))}
      </div>
    </div>
  )
}

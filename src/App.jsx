import { useState, useRef, useCallback } from 'react'
import VideoCapture from './components/VideoCapture'
import ARScene from './components/ARScene'
import useBodySegmentation from './hooks/useBodySegmentation'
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

  const segmentation = useBodySegmentation(videoRef, cameraReady)
  const personDetected = !!segmentation

  return (
    <div className="ar-container" style={{ width: videoDimensions.width || '100vw', height: videoDimensions.height || '100vh' }}>
      <VideoCapture
        onReady={handleVideoReady}
        className="ar-video"
      />
      {cameraReady && (
        <ARScene
          segmentation={segmentation}
          videoWidth={videoDimensions.width}
          videoHeight={videoDimensions.height}
          className="ar-canvas"
        />
      )}
      <div className="ar-hud">
        {!cameraReady && <p className="ar-status">Iniciando cámara...</p>}
        {cameraReady && !personDetected && (
          <p className="ar-status">Buscando personas…</p>
        )}
        {personDetected && <p className="ar-detection">Persona detectada</p>}
      </div>
    </div>
  )
}


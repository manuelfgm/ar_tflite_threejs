import { useState, useRef, useCallback } from 'react'
import VideoCapture from './components/VideoCapture'
import ARScene from './components/ARScene'
import useSemanticSegmentation from './hooks/useSemanticSegmentation'
import './App.css'

export default function App() {
  const videoRef = useRef(null)
  const [videoDimensions, setVideoDimensions] = useState({ width: 0, height: 0 })
  const [cameraReady, setCameraReady] = useState(false)
  const [modelFile, setModelFile] = useState(null)

  const handleVideoReady = useCallback((ref, width, height) => {
    videoRef.current = ref.current
    setVideoDimensions({ width, height })
    setCameraReady(true)
  }, [])

  const handleModelChange = useCallback((event) => {
    setModelFile(event.target.files?.[0] ?? null)
  }, [])

  const { imageData, classes, modelStatus, error } = useSemanticSegmentation(
    videoRef,
    cameraReady,
    videoDimensions.width,
    videoDimensions.height,
    modelFile,
  )

  return (
    <div className="ar-container" style={{ width: videoDimensions.width || '100vw', height: videoDimensions.height || '100vh' }}>
      <VideoCapture
        onReady={handleVideoReady}
        className="ar-video"
      />
      {cameraReady && (
        <ARScene
          imageData={imageData}
          videoWidth={videoDimensions.width}
          videoHeight={videoDimensions.height}
          className="ar-canvas"
        />
      )}
      <div className="ar-hud">
        {!cameraReady && <p className="ar-status">Iniciando cámara...</p>}
        <label className="ar-model-picker">
          Modelo (.tflite):
          <input type="file" accept=".tflite" onChange={handleModelChange} />
        </label>
        {modelStatus === 'idle' && <p className="ar-status">Selecciona un modelo .tflite de tu dispositivo</p>}
        {modelStatus === 'loading' && <p className="ar-status">Cargando modelo…</p>}
        {modelStatus === 'error' && <p className="ar-status ar-error">Error al cargar el modelo: {error}</p>}
        {modelStatus === 'ready' && classes.length === 0 && (
          <p className="ar-status">Analizando escena…</p>
        )}
        {classes.map((cls) => (
          <p key={cls} className="ar-detection">{cls}</p>
        ))}
      </div>
    </div>
  )
}




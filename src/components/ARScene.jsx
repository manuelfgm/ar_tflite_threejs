import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { MESH_POOL_SIZE } from '../constants'

/**
 * Renders a Three.js overlay canvas on top of the video.
 * Uses an OrthographicCamera with top-left origin matching CSS pixel coordinates
 * so that COCO-SSD bbox values map directly to world positions.
 *
 * For each active detection a pre-allocated mesh from the pool is positioned and
 * shown; unused pool slots are hidden.
 *
 * Props:
 *   detections  — array of { bbox: [x, y, w, h], class, score }
 *   videoWidth  — intrinsic width of the video stream (pixels)
 *   videoHeight — intrinsic height of the video stream (pixels)
 *   className   — optional CSS class for the canvas element
 */
export default function ARScene({ detections, videoWidth, videoHeight, className }) {
  const canvasRef = useRef(null)

  // Refs that persist across renders without triggering re-renders
  const threeRef = useRef(null) // { renderer, scene, camera, pool, rafId }

  // ── Initialise Three.js once ──────────────────────────────────────────────
  useEffect(() => {
    if (!videoWidth || !videoHeight) return
    const canvas = canvasRef.current
    if (!canvas) return

    // Renderer
    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true })
    renderer.setPixelRatio(window.devicePixelRatio)
    renderer.setSize(videoWidth, videoHeight)
    renderer.setClearColor(0x000000, 0) // transparent background

    // Scene
    const scene = new THREE.Scene()

    // OrthographicCamera: origin top-left, +X right, +Y down (matching CSS/canvas coords)
    // near/far chosen to include objects placed at z=0
    const camera = new THREE.OrthographicCamera(
      0,           // left
      videoWidth,  // right
      0,           // top
      videoHeight, // bottom
      -500,
      500,
    )
    camera.position.z = 100

    // Ambient + directional light so MeshStandardMaterial would also look good
    scene.add(new THREE.AmbientLight(0xffffff, 0.8))
    const dirLight = new THREE.DirectionalLight(0xffffff, 1.2)
    dirLight.position.set(0, -1, 1)
    scene.add(dirLight)

    // Pre-allocate mesh pool
    const pool = []
    for (let i = 0; i < MESH_POOL_SIZE; i++) {
      const geo = new THREE.BoxGeometry(1, 1, 1) // unit cube, scaled per detection
      const mat = new THREE.MeshNormalMaterial({ transparent: true, opacity: 0.85 })
      const mesh = new THREE.Mesh(geo, mat)

      // Wireframe edges for clear AR outline
      const edges = new THREE.EdgesGeometry(geo)
      const lineMat = new THREE.LineBasicMaterial({ color: 0x00ffff, linewidth: 2 })
      const wireframe = new THREE.LineSegments(edges, lineMat)
      mesh.add(wireframe)

      mesh.visible = false
      scene.add(mesh)
      pool.push(mesh)
    }

    // Animation loop — just rotation; mesh positions are updated via the
    // detections effect below (shared through threeRef)
    let rafId
    function animate() {
      rafId = requestAnimationFrame(animate)
      pool.forEach((mesh) => {
        if (mesh.visible) {
          mesh.rotation.y += 0.02
          mesh.rotation.x += 0.01
        }
      })
      renderer.render(scene, camera)
    }
    animate()

    threeRef.current = { renderer, scene, camera, pool, rafId: null }
    // store cancel handle separately to avoid stale closure
    threeRef.current.cancelAnimation = () => cancelAnimationFrame(rafId)

    return () => {
      cancelAnimationFrame(rafId)
      pool.forEach((mesh) => {
        mesh.geometry.dispose()
        mesh.material.dispose()
      })
      renderer.dispose()
      threeRef.current = null
    }
  }, [videoWidth, videoHeight])

  // ── Update mesh positions when detections change ──────────────────────────
  useEffect(() => {
    const three = threeRef.current
    if (!three || !videoWidth || !videoHeight) return

    const { pool } = three

    detections.forEach((det, i) => {
      if (i >= pool.length) return
      const mesh = pool[i]
      const [x, y, w, h] = det.bbox

      // Center of the bounding box in pixel coords (top-left origin, Y-down)
      const cx = x + w / 2
      const cy = y + h / 2

      // In our OrthographicCamera setup:
      //   world X = pixel X  (left=0, right=videoWidth)
      //   world Y = pixel Y  (top=0, bottom=videoHeight)
      mesh.position.set(cx, cy, 0)

      // Scale the unit cube to match bbox dimensions
      mesh.scale.set(w, h, Math.min(w, h))

      mesh.visible = true
    })

    // Hide unused pool slots
    for (let i = detections.length; i < pool.length; i++) {
      pool[i].visible = false
    }
  }, [detections, videoWidth, videoHeight])

  // ── Handle window/container resize ───────────────────────────────────────
  useEffect(() => {
    const three = threeRef.current
    if (!three || !videoWidth || !videoHeight) return
    const { renderer, camera } = three
    renderer.setSize(videoWidth, videoHeight)
    camera.right = videoWidth
    camera.bottom = videoHeight
    camera.updateProjectionMatrix()
  }, [videoWidth, videoHeight])

  return <canvas ref={canvasRef} className={className} />
}

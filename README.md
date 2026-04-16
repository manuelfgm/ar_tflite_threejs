# ar_tflite_threejs

A browser-based AR web app that uses your webcam to detect objects in real time (powered by [COCO-SSD](https://github.com/tensorflow/tfjs-models/tree/master/coco-ssd) via TensorFlow.js) and overlays an animated 3D cube on top of each detected target using [Three.js](https://threejs.org/).

By default the app looks for **TV screens** and **laptops** — the two COCO-80 classes closest to "monitor / screen". You can change the target classes at any time by editing `src/constants.js`.

---

## Requirements

| Tool | Minimum version |
|------|----------------|
| Node.js | 18 |
| npm | 9 |
| Browser | Chrome 90+, Edge 90+, Firefox 90+, Safari 16+ |

A **webcam** (or phone camera) is required. The app requests camera access on load — make sure to allow it when the browser prompts you.

> **HTTPS note:** `getUserMedia` only works on `localhost` or over HTTPS. The Vite dev server satisfies the `localhost` requirement automatically, so no extra configuration is needed during development.

---

## Getting started

```bash
# 1. Clone the repository
git clone https://github.com/your-username/ar_tflite_threejs.git
cd ar_tflite_threejs

# 2. Install dependencies
npm install

# 3. Start the development server
npm run dev
```

Vite will print the local URL (usually `http://localhost:5173`). Open it in your browser, allow camera access, and point the camera at a laptop or TV screen. An animated 3D cube will appear on top of the detected object.

---

## Available scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start the Vite dev server with hot-reload |
| `npm run build` | Build optimised static files into `dist/` |
| `npm run preview` | Serve the production build locally for testing |

---

## Configuration

All tuneable parameters live in [`src/constants.js`](src/constants.js):

| Constant | Default | Description |
|----------|---------|-------------|
| `TARGET_CLASSES` | `['tv', 'laptop']` | COCO-80 class names to detect |
| `DETECTION_INTERVAL_MS` | `100` | How often to run detection (ms). Lower = faster but heavier CPU/GPU usage |
| `MAX_DETECTIONS` | `5` | Maximum simultaneous detections per frame |
| `MIN_SCORE` | `0.5` | Minimum confidence threshold (0–1) |
| `MESH_POOL_SIZE` | `5` | Number of pre-allocated 3D meshes. Must be ≥ `MAX_DETECTIONS` |

---

## Project structure

```
ar_tflite_threejs/
├── index.html
├── vite.config.js
├── package.json
└── src/
    ├── main.jsx                    # App entry point
    ├── App.jsx                     # Root component — layout & state
    ├── App.css                     # Overlay CSS (stacked video + canvas)
    ├── constants.js                # All tuneable parameters
    ├── hooks/
    │   └── useObjectDetection.js   # Loads COCO-SSD, runs detection loop at ~10 fps
    └── components/
        ├── VideoCapture.jsx        # getUserMedia + <video> element
        └── ARScene.jsx             # Three.js renderer, mesh pool, animation loop
```

---

## How it works

1. **VideoCapture** opens the camera via `getUserMedia` and streams it into a `<video>` element.
2. **useObjectDetection** loads the `lite_mobilenet_v2` COCO-SSD model once and runs `model.detect()` every 100 ms, filtering results to `TARGET_CLASSES`.
3. **ARScene** mounts a transparent Three.js `<canvas>` on top of the video using CSS absolute positioning. It uses an `OrthographicCamera` whose frustum matches the video pixel dimensions, so COCO-SSD bounding-box coordinates map directly to world coordinates — no conversion needed. A pool of pre-allocated meshes is repositioned and scaled each frame to match the detections; unused meshes are hidden.

---

## Extending the app

- **Different object classes** — change `TARGET_CLASSES` in `src/constants.js` to any [COCO-80 label](https://github.com/tensorflow/tfjs-models/blob/master/coco-ssd/src/classes.ts).
- **Custom 3D model** — replace the `BoxGeometry` placeholder in `src/components/ARScene.jsx` with a `GLTFLoader` import and your own `.glb` file.
- **Performance** — increase `DETECTION_INTERVAL_MS` to reduce CPU load, or switch the TF.js backend to `wasm` for devices without a GPU.

---

## Deployment (GitHub Pages)

The repository includes a GitHub Actions workflow (`.github/workflows/deploy.yml`) that automatically builds and deploys the app to GitHub Pages on every push to `main`.

**One-time setup — enable GitHub Pages in your repository:**

1. Push the code to GitHub.
2. Go to your repository → **Settings** → **Pages**.
3. Under *Build and deployment*, set **Source** to **GitHub Actions**.
4. Save. The next push to `main` will trigger the workflow and publish the app.

Once deployed, the app will be available at:
```
https://<your-github-username>.github.io/ar_tflite_threejs/
```

> **Camera access on GitHub Pages:** GitHub Pages serves content over HTTPS, which is required for `getUserMedia`. No extra configuration is needed.

---

## License

MIT


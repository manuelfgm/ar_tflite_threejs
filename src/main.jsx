import { createRoot } from 'react-dom/client'
import App from './App'

// NOTE: StrictMode is intentionally omitted here.
// React 18 StrictMode runs effects twice in development, which causes
// TF.js and Three.js to initialise duplicate GPU contexts and leak resources.
createRoot(document.getElementById('root')).render(<App />)

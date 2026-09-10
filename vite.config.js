import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// When building for GitHub Pages the app lives at /<repo-name>/.
// In development (npm run dev) no base is needed so we default to '/'.
const base = process.env.NODE_ENV === 'production' ? '/ar_tflite_threejs/' : '/'

export default defineConfig({
  base,
  plugins: [react()],
  optimizeDeps: {
    exclude: ['@tensorflow/tfjs', '@tensorflow/tfjs-tflite/dist/tf-tflite.fesm.js'],
  },
})

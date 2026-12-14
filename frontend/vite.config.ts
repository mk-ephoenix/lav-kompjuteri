import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // In dev, forward API calls to the Go backend so the app can use relative /api URLs.
    proxy: {
      '/api': 'http://localhost:8080',
    },
  },
})

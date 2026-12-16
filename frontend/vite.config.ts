import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
// Wails runs `npm run dev` for `wails dev` and `npm run build` for `wails build`.
// There is no HTTP API to proxy: the frontend talks to Go through the generated
// bindings in ./wailsjs.
export default defineConfig({
  plugins: [react()],
})

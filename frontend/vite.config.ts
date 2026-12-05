import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // Forward /api/* to the FastAPI backend during development.
    // The browser only talks to the Vite server, so no CORS setup is needed,
    // and the OpenAI key never leaves the backend.
    proxy: {
      '/api': 'http://localhost:8000',
    },
  },
})

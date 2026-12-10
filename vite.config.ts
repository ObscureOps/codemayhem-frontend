import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Keep browser requests same-origin in development. This avoids CORS preflight
// failures locally; the deployed API/compiler must still allow the production origin.
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        target: 'https://codemayhem-api.dcism.org',
        changeOrigin: true,
        secure: true,
      },
      '/signin': {
        target: 'https://codemayhem-api.dcism.org',
        changeOrigin: true,
        secure: true,
      },
      '/sql': {
        target: 'https://codemayhem-api.dcism.org',
        changeOrigin: true,
        secure: true,
      },
      '/compiler': {
        target: 'https://compilerms.dcism.org',
        changeOrigin: true,
        secure: true,
        rewrite: (path) => path.replace(/^\\/compiler/, ''),
      },
    },
  },
})

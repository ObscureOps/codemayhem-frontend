import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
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

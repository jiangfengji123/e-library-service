import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => {
  const { LIBRARY_API_URL = 'http://127.0.0.1:8080' } = loadEnv(mode, process.cwd(), 'LIBRARY_')
  const proxy = {
    '/api': {
      target: LIBRARY_API_URL,
      changeOrigin: true,
      rewrite: (path) => path.replace(/^\/api(?=\/)/, ''),
    },
  }
  return {
    plugins: [react()],
    server: { host: '127.0.0.1', port: 5173, strictPort: true, proxy },
    preview: { host: '127.0.0.1', port: 4173, strictPort: true, proxy },
  }
})

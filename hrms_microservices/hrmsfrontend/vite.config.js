import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/v1/user/api': {
        target: 'http://127.0.0.1:8081',
        changeOrigin: true,
      },
      '/api/payroll': {
        target: 'http://127.0.0.1:8082',
        changeOrigin: true,
      },
    },
  },
})

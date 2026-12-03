import process from 'node:process'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  base: process.env.VITE_BASE_PATH || './',
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    proxy: {
      '/eios-api': {
        target: 'https://eios.ktgs.ru/api',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/eios-api/, ''),
      },
      '/ktgs-site': {
        target: 'https://www.ktgs.ru',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/ktgs-site/, ''),
      },
    },
  },
})

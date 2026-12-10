import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// nginx (see /etc/nginx/conf.d/code-editor.conf) has a dedicated location for this port that
// preserves the full /app/5173/ prefix instead of stripping it, so base must match that prefix
// for asset URLs to resolve correctly behind the workshop's CloudFront proxy.
export default defineConfig({
  base: '/app/5173/',
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    port: 5173,
    allowedHosts: true,
    proxy: {
      '/app/5173/api': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/app\/5173/, ''),
      },
    },
  },
})

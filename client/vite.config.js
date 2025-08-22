import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:5000',  // Backend-ul Express
        changeOrigin: true,
        secure: false,
        rewrite: (path) => {
          console.log(`🔄 Proxy redirect: ${path} → http://localhost:5000${path}`);
          return path;
        }
      }
    }
  }
})
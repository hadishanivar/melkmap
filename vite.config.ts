import { defineConfig } from 'vite'
import path from "path"
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { cloudflare } from "@cloudflare/vite-plugin"

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), cloudflare()],
  server: {
    host: '0.0.0.0',
    // Allow the sandbox preview domains (e.g. https://5173-<id>.e2b.app)
    allowedHosts: true,
  },
  // `npm run build && npm start` serves the production build (SPA + the
  // Hono worker that proxies /divar). Works on a Windows server too — see
  // docs/windows-server.md.
  preview: {
    host: '0.0.0.0',
    port: 4002,
    strictPort: true,
    allowedHosts: true,
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
})

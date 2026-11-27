import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const rootDir = path.dirname(fileURLToPath(import.meta.url))

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@shared': path.resolve(rootDir, '../shared'),
    },
  },
  build: {
    // Keep player files out of the editor's /assets folder when both sites share one host.
    assetsDir: 'player-assets',
  },
  server: {
    host: true,
    port: 5174,
  },
})

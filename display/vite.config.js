import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const rootDir = path.dirname(fileURLToPath(import.meta.url))

export default defineConfig({
  plugins: [react()],
  resolve: {
    dedupe: ['react', 'react-dom'],
    alias: {
      '@shared': path.resolve(rootDir, '../shared'),
      // Shared widgets live outside this package — pin React to display/node_modules.
      react: path.resolve(rootDir, 'node_modules/react'),
      'react-dom': path.resolve(rootDir, 'node_modules/react-dom'),
      'react/jsx-runtime': path.resolve(rootDir, 'node_modules/react/jsx-runtime.js'),
      'react/jsx-dev-runtime': path.resolve(rootDir, 'node_modules/react/jsx-dev-runtime.js'),
    },
  },
  build: {
    // Keep player files out of the editor's /assets folder when both sites share one host.
    assetsDir: 'player-assets',
  },
  server: {
    host: true,
    port: 5174,
    fs: {
      allow: [rootDir, path.resolve(rootDir, '../shared')],
    },
  },
})

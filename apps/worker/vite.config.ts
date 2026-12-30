import { resolve } from 'node:path'

import { cloudflare } from '@cloudflare/vite-plugin'
import { defineConfig } from 'vite'

/** Where a run that must start empty keeps its families, as the journeys and Lighthouse do. */
const statePath = process.env.WORKER_STATE

/** The Worker, over the web app `apps/web` builds first. */
export default defineConfig({
  plugins: [
    cloudflare({
      persistState: statePath === undefined ? true : { path: statePath }
    })
  ],
  publicDir: '../web/dist',
  resolve: {
    alias: {
      '@': resolve(import.meta.dirname, './src')
    }
  },
  server: {
    host: '127.0.0.1',
    port: 8790,
    strictPort: true
  }
})

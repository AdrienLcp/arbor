import { bindings, defineConfig, exports } from 'cf/config'

import * as entrypoint from './src/index.ts' with { type: 'cf-worker' }

export default defineConfig({
  worker: {
    // Pages go through the worker so an unknown address answers 404; built files skip it.
    assets: {
      notFoundHandling: 'single-page-application',
      runWorkerFirst: [
        '/*',
        '!/assets/*',
        '!/fonts/*',
        '!/favicon.svg',
        '!/favicon.ico',
        '!/apple-touch-icon.png',
        '!/icon-192.png',
        '!/icon-512.png',
        '!/icon-maskable-512.png',
        '!/manifest.webmanifest',
        '!/sw.js',
        '!/og-image.png',
        '!/robots.txt',
        '!/sitemap.xml'
      ]
    },
    compatibilityDate: '2026-11-05',
    domains: ['arbor.adrienlcp.com'],
    entrypoint,
    env: {
      // The publisher's key for erasing one person: `pnpm worker:secret`.
      ADMIN_KEY: bindings.secret(),
      ASSETS: bindings.assets()
    },
    // The free plan only offers Durable Objects backed by SQLite.
    exports: {
      FamilyRoom: exports.durableObject({
        storage: 'sqlite'
      })
    },
    name: 'arbor',
    observability: {
      enabled: true
    },
    workersDev: false
  }
})

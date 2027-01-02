import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

import { chromium } from '@playwright/test'
import { createServer } from 'vite'

import { SHARE_CARD_SIZE } from '../src/infrastructure/seo/share-card-size.ts'

if (process.argv.includes('--help') || process.argv.includes('-h')) {
  process.stdout.write(`pnpm share-images — prints the share card and the raster icons from their
sources: share-card.html into og-image.png, favicon.svg into the app icons,
the iOS home-screen icon and favicon.ico. Run it after changing either source.

Usage: pnpm share-images [-h, --help]

Needs Chromium for Playwright. Writes apps/web/public/og-image.png,
apple-touch-icon.png, icon-192.png, icon-512.png, icon-maskable-512.png and
favicon.ico. Exits 0 once written, 1 on a failure.\n`)
  process.exit(0)
}

/**
 * Prints the share card and the raster icons from their sources:
 * `share-card.html` into `og-image.png`, `favicon.svg` into the app icons,
 * the iOS home-screen icon and the `favicon.ico` some crawlers ask for
 * whatever the page links.
 */

const WEB_DIR = join(import.meta.dirname, '..')
const PUBLIC_DIR = join(WEB_DIR, 'public')

/** Home-screen squares are full-bleed on the album's paper, the mark kept clear of rounded corners and Android's maskable circle. */
const APP_ICON_BACKGROUND = '#f1f5f8'
const IOS_TOUCH_ICON_SIZE = 180
const APP_ICON_MARK_SHARE = 0.7
const MASKABLE_ICON_MARK_SHARE = 0.58
const LEGACY_ICO_SIZE = 48

/** An ICO file holding one PNG image, which every browser reads since Vista. */
const icoWrapping = (png: Buffer, size: number): Buffer => {
  const header = Buffer.alloc(6)
  header.writeUInt16LE(1, 2)
  header.writeUInt16LE(1, 4)
  const entry = Buffer.alloc(16)
  entry.writeUInt8(size, 0)
  entry.writeUInt8(size, 1)
  entry.writeUInt16LE(1, 4)
  entry.writeUInt16LE(32, 6)
  entry.writeUInt32LE(png.length, 8)
  entry.writeUInt32LE(header.length + entry.length, 12)
  return Buffer.concat([header, entry, png])
}

const server = await createServer({
  logLevel: 'error',
  root: WEB_DIR,
  server: { port: 0 }
})
await server.listen()
const origin = server.resolvedUrls?.local[0]?.replace(/\/$/, '')

if (origin === undefined) {
  throw new Error('The Vite server gave no local URL')
}

const browser = await chromium.launch()

try {
  const page = await browser.newPage({ viewport: SHARE_CARD_SIZE })

  await page.goto(`${origin}/share-card.html`)
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: join(PUBLIC_DIR, 'og-image.png') })

  const favicon = await readFile(join(PUBLIC_DIR, 'favicon.svg'), 'utf8')
  const renderFavicon = async (
    size: number,
    background: string,
    markShare = 1
  ): Promise<Buffer> => {
    const markSize = Math.round(size * markShare)
    await page.setViewportSize({ height: size, width: size })
    await page.setContent(
      `<body style="margin:0;height:100vh;display:grid;place-items:center;background:${background}">${favicon.replace(
        '<svg ',
        `<svg width="${markSize}" height="${markSize}" `
      )}</body>`
    )
    return page.screenshot({ omitBackground: background === 'transparent' })
  }

  await writeFile(
    join(PUBLIC_DIR, 'apple-touch-icon.png'),
    await renderFavicon(
      IOS_TOUCH_ICON_SIZE,
      APP_ICON_BACKGROUND,
      APP_ICON_MARK_SHARE
    )
  )
  await writeFile(
    join(PUBLIC_DIR, 'icon-192.png'),
    await renderFavicon(192, APP_ICON_BACKGROUND, APP_ICON_MARK_SHARE)
  )
  await writeFile(
    join(PUBLIC_DIR, 'icon-512.png'),
    await renderFavicon(512, APP_ICON_BACKGROUND, APP_ICON_MARK_SHARE)
  )
  await writeFile(
    join(PUBLIC_DIR, 'icon-maskable-512.png'),
    await renderFavicon(512, APP_ICON_BACKGROUND, MASKABLE_ICON_MARK_SHARE)
  )
  await writeFile(
    join(PUBLIC_DIR, 'favicon.ico'),
    icoWrapping(
      await renderFavicon(LEGACY_ICO_SIZE, 'transparent'),
      LEGACY_ICO_SIZE
    )
  )
} finally {
  await browser.close()
  await server.close()
}

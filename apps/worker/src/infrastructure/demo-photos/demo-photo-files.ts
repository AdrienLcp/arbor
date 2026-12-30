import type { DemoPhotoFiles } from '@/domain/demo/open-demo-family'

import weddingFull from './auguste-marie-wedding-full.webp.bin'
import weddingThumbnail from './auguste-marie-wedding-thumbnail.webp.bin'
import portraitFull from './auguste-portrait-full.webp.bin'
import portraitThumbnail from './auguste-portrait-thumbnail.webp.bin'

/** The images of the demo family's two photos, bundled with the worker (sources in `README.md`). */
export const DEMO_PHOTO_FILES: DemoPhotoFiles = {
  'auguste-marie-wedding': {
    full: new Uint8Array(weddingFull),
    thumbnail: new Uint8Array(weddingThumbnail)
  },
  'auguste-portrait': {
    full: new Uint8Array(portraitFull),
    thumbnail: new Uint8Array(portraitThumbnail)
  }
}

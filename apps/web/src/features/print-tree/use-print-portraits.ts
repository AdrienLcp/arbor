import { useEffect, useState } from 'react'

import type { EntityId } from '@arbor/protocol/entity-id'
import { CENTRED_FRAMING } from '@arbor/protocol/photo'

import { useOpenFamily } from '@/features/family-pages/family-loader'
import { fetchPhotoFile } from '@/infrastructure/api/family-api'

import { portraitDataUrl } from './portrait-data-url'
import { STICKER_ART } from './sticker-art'

/**
 * The portraits a printed sheet embeds, as data URLs cropped to the sticker's
 * art, by photo id. Filled as they arrive; a portrait that fails to load is
 * left out and its sticker keeps its plain art.
 */
export const usePrintPortraits = (
  photoIds: readonly EntityId[]
): ReadonlyMap<EntityId, string> => {
  const { family, familyId, key } = useOpenFamily()
  const [portraits, setPortraits] = useState<ReadonlyMap<EntityId, string>>(
    new Map()
  )
  // One line per photo, its framing included, so a reframed portrait is drawn again.
  const wanted = family.family.photos
    .filter((photo) => photoIds.includes(photo.id))
    .map(({ framing, id }) => {
      const { x, y, zoom } = framing ?? CENTRED_FRAMING
      return [id, x, y, zoom].join(' ')
    })
    .sort()
    .join('\n')

  useEffect(() => {
    if (wanted === '') return
    const controller = new AbortController()
    for (const line of wanted.split('\n')) {
      const [photoId = '', x, y, zoom] = line.split(' ')
      const framing = { x: Number(x), y: Number(y), zoom: Number(zoom) }
      void fetchPhotoFile({
        familyId,
        key,
        photoId,
        signal: controller.signal,
        variant: 'thumbnail'
      })
        .then((file) =>
          file.status === 'success'
            ? portraitDataUrl({
                framing,
                image: file.data,
                size: STICKER_ART
              })
            : null
        )
        .then((url) => {
          if (url === null || controller.signal.aborted) return
          setPortraits((known) => new Map(known).set(photoId, url))
        })
    }
    return () => controller.abort()
  }, [familyId, key, wanted])

  return portraits
}

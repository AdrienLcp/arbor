import { useEffect, useState } from 'react'

import type { EntityId } from '@arbor/protocol/entity-id'
import type { PhotoVariant } from '@arbor/protocol/photo-file'

import { useOpenFamily } from '@/features/family-pages/family-loader'
import {
  type FamilyAccess,
  fetchPhotoFile
} from '@/infrastructure/api/family-api'

/**
 * A photo's images never change once stored, so each is fetched once per
 * page life and its blob address shared by every sticker that shows it.
 * A failed fetch is forgotten, to be tried again on the next showing.
 */
const loadedUrls = new Map<string, Promise<string | null>>()
/** The addresses already known, read at once by a sticker drawn anew: waiting on the promise would blink its photo. */
const readyUrls = new Map<string, string>()

const cacheKeyOf = (
  { familyId, key }: FamilyAccess,
  photoId: EntityId,
  variant: PhotoVariant
): string => [familyId, key, photoId, variant].join('/')

const loadPhotoUrl = (
  access: FamilyAccess,
  photoId: EntityId,
  variant: PhotoVariant
): Promise<string | null> => {
  const cacheKey = cacheKeyOf(access, photoId, variant)
  const known = loadedUrls.get(cacheKey)
  if (known !== undefined) return known

  const loading = fetchPhotoFile({ ...access, photoId, variant }).then(
    (file) => {
      if (file.status === 'success') {
        const url = URL.createObjectURL(file.data)
        readyUrls.set(cacheKey, url)
        return url
      }
      loadedUrls.delete(cacheKey)
      return null
    }
  )
  loadedUrls.set(cacheKey, loading)
  return loading
}

/** The address an `<img>` shows a photo's image from; `null` while it loads, or when there is none to show. */
export const usePhotoUrl = (
  photoId: EntityId | null,
  variant: PhotoVariant
): string | null => {
  const { familyId, key } = useOpenFamily()
  const [loaded, setLoaded] = useState<{ id: string; url: string } | null>(null)

  useEffect(() => {
    if (photoId === null) return
    let isShowing = true
    void loadPhotoUrl({ familyId, key }, photoId, variant).then((url) => {
      if (isShowing && url !== null) setLoaded({ id: photoId, url })
    })
    return () => {
      isShowing = false
    }
  }, [familyId, key, photoId, variant])

  if (photoId === null) return null
  if (loaded?.id === photoId) return loaded.url
  return readyUrls.get(cacheKeyOf({ familyId, key }, photoId, variant)) ?? null
}

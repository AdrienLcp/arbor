import type React from 'react'

import type { EntityId } from '@arbor/protocol/entity-id'

import { useOpenFamily } from '@/features/family-pages/family-loader'

import { framingStyle } from './photo-framing'
import { usePhotoUrl } from './use-photo-url'

type PortraitImageProps = {
  photoId: EntityId | null
}

/** A person's portrait laid over the monogram on their sticker's art, framed as the family chose, once its thumbnail has arrived. */
export const PortraitImage: React.FC<PortraitImageProps> = ({ photoId }) => {
  const url = usePhotoUrl(photoId, 'thumbnail')
  const { family } = useOpenFamily()
  const framing =
    family.family.photos.find((photo) => photo.id === photoId)?.framing ?? null

  return url === null ? null : (
    <img
      alt=''
      className='sticker-portrait'
      draggable={false}
      src={url}
      style={framingStyle(framing)}
    />
  )
}

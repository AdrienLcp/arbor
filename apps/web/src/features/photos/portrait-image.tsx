import { classNames } from '@adrienlcp/react'
import type React from 'react'
import { useState } from 'react'

import type { EntityId } from '@arbor/protocol/entity-id'

import { useOpenFamily } from '@/features/family-pages/family-loader'

import { framingStyle } from './photo-framing'
import { usePhotoUrl } from './use-photo-url'

import './portrait-image.sass'

type PortraitImageProps = {
  photoId: EntityId | null
}

/** A person's portrait laid over the monogram on their sticker's art, framed as the family chose. The monogram shows until the sticker is hovered, focused or open. */
export const PortraitImage: React.FC<PortraitImageProps> = ({ photoId }) => {
  const url = usePhotoUrl(photoId, 'thumbnail')
  const [isArriving] = useState(url === null)
  const { family } = useOpenFamily()
  const framing =
    family.family.photos.find((photo) => photo.id === photoId)?.framing ?? null

  return url === null ? null : (
    <img
      alt=''
      className={classNames('sticker-portrait', isArriving && 'arriving')}
      decoding='sync'
      draggable={false}
      src={url}
      style={framingStyle(framing)}
    />
  )
}

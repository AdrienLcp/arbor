import type React from 'react'
import { useEffect, useRef, useState } from 'react'
import { Tooltip, TooltipTrigger } from 'react-aria-components'

import type { EntityId } from '@arbor/protocol/entity-id'

import { PortraitImage } from './portrait-image'

import './photo-peek.sass'

/** Long enough that a pointer crossing the tree leaves no trail of photos. */
const REST_MS = 120
/** The canvas glides to the person the keyboard reaches: their photo waits for the sticker to stand still. */
const KEYBOARD_REST_MS = 260

type PhotoPeekProps = {
  /** A react-aria button: the sticker the photo belongs to. */
  children: React.ReactElement
  /** The photo already shows on the sticker. */
  isDisabled: boolean
  name: string
  photoId: EntityId
}

/** A person's photo beside their sticker for as long as the pointer or the keyboard rests on it. A touch opens their sheet instead, where the photo is. */
export const PhotoPeek: React.FC<PhotoPeekProps> = ({
  children,
  isDisabled,
  name,
  photoId
}) => {
  const [isOpen, setIsOpen] = useState(false)
  const opening = useRef<ReturnType<typeof setTimeout>>(undefined)

  const changeOpen = (willOpen: boolean) => {
    clearTimeout(opening.current)
    if (
      willOpen &&
      document.activeElement?.matches('.tree-card:focus-visible')
    ) {
      opening.current = setTimeout(() => setIsOpen(true), KEYBOARD_REST_MS)
    } else {
      setIsOpen(willOpen)
    }
  }
  useEffect(() => () => clearTimeout(opening.current), [])

  // The tree moves under the photo, which would stay behind.
  useEffect(() => {
    if (!isOpen) return
    const close = () => setIsOpen(false)
    window.addEventListener('wheel', close, { passive: true })
    window.addEventListener('pointerdown', close)
    return () => {
      window.removeEventListener('wheel', close)
      window.removeEventListener('pointerdown', close)
    }
  }, [isOpen])

  return (
    <TooltipTrigger
      closeDelay={0}
      delay={REST_MS}
      isDisabled={isDisabled}
      isOpen={isOpen && !isDisabled}
      onOpenChange={changeOpen}
    >
      {children}
      <Tooltip className='photo-peek' offset={12} placement='right'>
        <span className='photo-peek-art'>
          <PortraitImage photoId={photoId} />
        </span>
        {name}
      </Tooltip>
    </TooltipTrigger>
  )
}

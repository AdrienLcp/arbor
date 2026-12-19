import type React from 'react'
import { useRef, useState } from 'react'

import {
  CENTRED_FRAMING,
  PHOTO_FRAMING_MAX_ZOOM,
  type Photo,
  type PhotoFraming
} from '@arbor/protocol/photo'

import { EditFailureNotice } from '@/features/family-edits/edit-failure-notice'
import type { FamilyEdit } from '@/features/family-edits/use-family-edit'
import { STICKER_ART } from '@/features/print-tree/sticker-art'
import { Button } from '@/presentation/components/button'
import { CheckIcon, RecenterIcon } from '@/presentation/components/icons'
import { Slider } from '@/presentation/components/slider'
import { useTranslate } from '@/presentation/i18n/i18n-context'

import {
  framingDraggedBy,
  framingStyle,
  framingZoomedTo
} from './photo-framing'
import { usePhotoUrl } from './use-photo-url'

import './portrait-framing.sass'

type PortraitFramingProps = {
  edit: FamilyEdit
  /** Back to the photo, saved or not. */
  onDone: () => void
  photo: Photo
}

/** How far an arrow key slides the picture, as a share of the box. */
const KEY_STEP = 0.1
const ZOOM_STEP = 0.05

const ARROWS: Readonly<Record<string, { x: number; y: number }>> = {
  ArrowDown: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 }
}

const isCentred = ({ x, y, zoom }: PhotoFraming) =>
  x === CENTRED_FRAMING.x && y === CENTRED_FRAMING.y && zoom === 1

/** The portrait in a box shaped like the sticker's art (a button only so keys reach it: pressing it does nothing): a finger slides it, a slider enlarges it, and the sticker shows what the box shows. */
export const PortraitFraming: React.FC<PortraitFramingProps> = ({
  edit,
  onDone,
  photo
}) => {
  const translate = useTranslate()
  const url = usePhotoUrl(photo.id, 'full')
  const [framing, setFraming] = useState(photo.framing ?? CENTRED_FRAMING)
  const box = useRef<HTMLButtonElement>(null)
  const image = useRef<HTMLImageElement>(null)
  const grip = useRef<{ x: number; y: number } | null>(null)

  /** The box and the picture as drawn now; `null` until the picture has loaded. */
  const measured = () => {
    const boxElement = box.current
    const imageElement = image.current
    if (boxElement === null || imageElement === null) return null
    if (imageElement.naturalWidth === 0) return null
    const { height, width } = boxElement.getBoundingClientRect()
    return {
      box: { height, width },
      image: {
        height: imageElement.naturalHeight,
        width: imageElement.naturalWidth
      }
    }
  }

  const slide = (moved: { x: number; y: number }) => {
    const sizes = measured()
    if (sizes === null) return
    setFraming((current) =>
      framingDraggedBy({ ...sizes, framing: current, moved })
    )
  }

  const zoomTo = (zoom: number) => {
    const sizes = measured()
    if (sizes === null) return
    setFraming((current) =>
      framingZoomedTo({ ...sizes, framing: current, zoom })
    )
  }

  return (
    <div className='portrait-framing'>
      <button
        aria-describedby='portrait-framing-hint'
        aria-label={translate('photos.framing.area')}
        className='portrait-framing-box'
        onKeyDown={(event) => {
          const arrow = ARROWS[event.key]
          const boxElement = box.current
          if (arrow === undefined || boxElement === null) return
          event.preventDefault()
          const { height, width } = boxElement.getBoundingClientRect()
          slide({
            x: arrow.x * width * KEY_STEP,
            y: arrow.y * height * KEY_STEP
          })
        }}
        onPointerCancel={() => {
          grip.current = null
        }}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId)
          grip.current = { x: event.clientX, y: event.clientY }
        }}
        onPointerMove={(event) => {
          if (grip.current === null) return
          slide({
            x: event.clientX - grip.current.x,
            y: event.clientY - grip.current.y
          })
          grip.current = { x: event.clientX, y: event.clientY }
        }}
        onPointerUp={() => {
          grip.current = null
        }}
        ref={box}
        style={{
          '--art-ratio': `${STICKER_ART.width} / ${STICKER_ART.height}`
        }}
        type='button'
      >
        {url === null ? null : (
          <img
            alt={photo.caption}
            className='portrait-framing-image'
            draggable={false}
            ref={image}
            src={url}
            style={framingStyle(framing)}
          />
        )}
      </button>
      <p className='portrait-framing-hint' id='portrait-framing-hint'>
        {translate('photos.framing.hint')}
      </p>
      <Slider
        label={translate('photos.framing.zoom')}
        maxValue={PHOTO_FRAMING_MAX_ZOOM}
        minValue={1}
        onChange={zoomTo}
        step={ZOOM_STEP}
        value={framing.zoom}
      />
      {edit.failure === null ? null : (
        <EditFailureNotice failure={edit.failure} />
      )}
      <Button
        isBlock
        isPending={edit.isPending}
        onPress={() =>
          edit.save(
            [
              {
                after: { framing },
                before: { framing: photo.framing },
                photoId: photo.id,
                type: 'photo.update'
              }
            ],
            onDone
          )
        }
      >
        <CheckIcon aria-hidden='true' />
        {translate('photos.framing.save')}
      </Button>
      <Button
        isBlock
        isDisabled={edit.isPending || isCentred(framing)}
        onPress={() => setFraming(CENTRED_FRAMING)}
        variant='ghost'
      >
        <RecenterIcon aria-hidden='true' />
        {translate('photos.framing.centre')}
      </Button>
      <Button
        isBlock
        isDisabled={edit.isPending}
        onPress={() => {
          edit.dismissFailure()
          onDone()
        }}
        variant='ghost'
      >
        {translate('photos.framing.cancel')}
      </Button>
    </div>
  )
}

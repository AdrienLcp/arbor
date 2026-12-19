import type React from 'react'

import {
  CENTRED_FRAMING,
  PHOTO_FRAMING_MAX_ZOOM,
  type PhotoFraming
} from '@arbor/protocol/photo'

type Size = { height: number; width: number }
type Rect = Size & { x: number; y: number }

/**
 * Where a picture of `image` size lands in a `box` under `framing`: scaled to
 * cover the box, then `zoom` times more, slid like CSS `object-position`. The
 * art-photo mixin draws the same rectangle on screen.
 */
export const framedImageRect = ({
  box,
  framing,
  image
}: {
  box: Size
  framing: PhotoFraming | null
  image: Size
}): Rect => {
  const { x, y, zoom } = framing ?? CENTRED_FRAMING
  const scale = Math.max(box.width / image.width, box.height / image.height)
  const width = image.width * scale * zoom
  const height = image.height * scale * zoom
  return {
    height,
    width,
    x: (box.width - width) * x,
    y: (box.height - height) * y
  }
}

const clampFraction = (value: number) => Math.min(1, Math.max(0, value))

/** Below half a pixel of room, the picture fills that side: rounding, not room to slide. */
const NO_ROOM = 0.5

/** The fraction after a slide of `moved` pixels where the picture overflows the box by `room`. */
const slidden = (fraction: number, moved: number, room: number) =>
  Math.abs(room) < NO_ROOM ? fraction : clampFraction(fraction + moved / room)

/** The framing after the picture was dragged by `moved` pixels inside `box`, following the finger. */
export const framingDraggedBy = ({
  box,
  framing,
  image,
  moved
}: {
  box: Size
  framing: PhotoFraming
  image: Size
  moved: { x: number; y: number }
}): PhotoFraming => {
  const drawn = framedImageRect({ box, framing, image })
  return {
    ...framing,
    x: slidden(framing.x, moved.x, box.width - drawn.width),
    y: slidden(framing.y, moved.y, box.height - drawn.height)
  }
}

/** The framing enlarged to `zoom`, keeping what sits in the middle of the box in the middle. */
export const framingZoomedTo = ({
  box,
  framing,
  image,
  zoom
}: {
  box: Size
  framing: PhotoFraming
  image: Size
  zoom: number
}): PhotoFraming => {
  const before = framedImageRect({ box, framing, image })
  const zoomed = {
    ...framing,
    zoom: Math.min(PHOTO_FRAMING_MAX_ZOOM, Math.max(1, zoom))
  }
  const after = framedImageRect({ box, framing: zoomed, image })
  /** The fraction that slides the picture's point under the box's middle back there. */
  const keepMiddle = (
    fraction: number,
    side: number,
    offset: number,
    drawnBefore: number,
    drawnAfter: number
  ) => {
    const middle = (side / 2 - offset) / drawnBefore
    const room = side - drawnAfter
    return Math.abs(room) < NO_ROOM
      ? fraction
      : clampFraction((side / 2 - middle * drawnAfter) / room)
  }
  return {
    x: keepMiddle(framing.x, box.width, before.x, before.width, after.width),
    y: keepMiddle(framing.y, box.height, before.y, before.height, after.height),
    zoom: zoomed.zoom
  }
}

/** The custom properties the art-photo mixin frames a picture by. */
export const framingStyle = (
  framing: PhotoFraming | null
): React.CSSProperties => {
  const { x, y, zoom } = framing ?? CENTRED_FRAMING
  return {
    '--framing-x': String(x),
    '--framing-y': String(y),
    '--framing-zoom': String(zoom)
  }
}

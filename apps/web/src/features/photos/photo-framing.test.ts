import { describe, expect, it } from 'vitest'

import {
  framedImageRect,
  framingDraggedBy,
  framingZoomedTo
} from './photo-framing'

type Rect = ReturnType<typeof framedImageRect>
/** To the hundredth of a pixel: the scale leaves floating-point dust. */
const rounded = (rect: Rect): Rect => ({
  height: Math.round(rect.height * 100) / 100,
  width: Math.round(rect.width * 100) / 100,
  x: Math.round(rect.x * 100) / 100 + 0,
  y: Math.round(rect.y * 100) / 100 + 0
})

const box = { height: 66, width: 102 }
/** A portrait picture, taller than the art is. */
const image = { height: 400, width: 300 }

describe('framedImageRect', () => {
  it('centres a picture scaled to cover the box when nobody framed it', () => {
    expect(rounded(framedImageRect({ box, framing: null, image }))).toEqual({
      height: 136,
      width: 102,
      x: 0,
      y: -35
    })
  })

  it('keeps the top of the picture in the box at y 0, zoomed twice', () => {
    expect(
      rounded(
        framedImageRect({ box, framing: { x: 0.5, y: 0, zoom: 2 }, image })
      )
    ).toEqual({ height: 272, width: 204, x: -51, y: 0 })
  })
})

describe('framingDraggedBy', () => {
  it('follows the finger: dragging the picture down shows more of its top', () => {
    const framing = { x: 0.5, y: 0.5, zoom: 1 }
    const dragged = framingDraggedBy({
      box,
      framing,
      image,
      moved: { x: 40, y: 35 }
    })
    // The picture exactly fills the width, so it cannot slide sideways.
    expect(dragged).toEqual({ x: 0.5, y: 0, zoom: 1 })
    expect(rounded(framedImageRect({ box, framing: dragged, image })).y).toBe(0)
  })

  it('stops at the edge rather than showing past the picture', () => {
    const framing = { x: 0.5, y: 0.5, zoom: 1 }
    expect(
      framingDraggedBy({ box, framing, image, moved: { x: 0, y: -500 } }).y
    ).toBe(1)
  })
})

describe('framingZoomedTo', () => {
  it('keeps the middle of the box on the same point of the picture', () => {
    const framing = { x: 0.5, y: 0.2, zoom: 1 }
    const middleOf = (rect: Rect) => ({
      x: (box.width / 2 - rect.x) / rect.width,
      y: (box.height / 2 - rect.y) / rect.height
    })
    const before = middleOf(framedImageRect({ box, framing, image }))
    const zoomed = framingZoomedTo({ box, framing, image, zoom: 2 })
    const after = middleOf(framedImageRect({ box, framing: zoomed, image }))
    expect(after.x).toBeCloseTo(before.x)
    expect(after.y).toBeCloseTo(before.y)
  })
})

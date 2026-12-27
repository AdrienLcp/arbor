import { describe, expect, it } from 'vitest'

import { cropToFormat } from './photo-format'
import { WHOLE_PHOTO } from './photo-resize'

const wide = { height: 500, width: 1000 }
const tall = { height: 1000, width: 500 }

describe('cropToFormat', () => {
  it('keeps the middle of a wide picture at its full height', () => {
    expect(cropToFormat('square', wide)).toEqual({
      height: 1,
      width: 0.5,
      x: 0.25,
      y: 0
    })
  })

  it('keeps the middle of a tall picture at its full width', () => {
    expect(cropToFormat('landscape', tall)).toEqual({
      height: 0.375,
      width: 1,
      x: 0,
      y: 0.3125
    })
  })

  it('keeps the whole picture when it already has the format, or none is set', () => {
    expect(cropToFormat('portrait', { height: 400, width: 300 })).toEqual(
      WHOLE_PHOTO
    )
    expect(cropToFormat('free', wide)).toEqual(WHOLE_PHOTO)
  })
})

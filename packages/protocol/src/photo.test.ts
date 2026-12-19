import { describe, expect, it } from 'vitest'

import { photoFieldsSchema, photoSchema } from './photo.ts'

describe('photoSchema', () => {
  it('reads a photo stored before framing existed as centred', () => {
    const stored = { caption: '', date: null, id: 'p1', personId: null }
    expect(photoSchema.parse(stored).framing).toBeNull()
  })
})

describe('photoFieldsSchema', () => {
  it('leaves the framing out of an edit that does not change it', () => {
    expect(photoFieldsSchema.parse({ caption: 'Wedding' })).toEqual({
      caption: 'Wedding'
    })
  })
})

import { z } from 'zod'

import { entityIdSchema } from './entity-id.ts'
import { fuzzyDateSchema } from './fuzzy-date.ts'

const CAPTION_MAX_LENGTH = 1000

/** A fraction of the image, from 0 at its left or top edge to 1 at its right or bottom edge. */
const imageFractionSchema = z.number().min(0).max(1)

export const PHOTO_FRAMING_MAX_ZOOM = 4

/**
 * How the photo fills a sticker's art: scaled to cover the box, then `zoom`
 * times more, slid to `x` and `y` the way CSS `object-position` slides it
 * (0.5 centres it). The same numbers frame any box, whatever its shape.
 */
export const photoFramingSchema = z.object({
  x: imageFractionSchema,
  y: imageFractionSchema,
  zoom: z.number().min(1).max(PHOTO_FRAMING_MAX_ZOOM)
})
export type PhotoFraming = z.infer<typeof photoFramingSchema>

export const CENTRED_FRAMING: PhotoFraming = { x: 0.5, y: 0.5, zoom: 1 }

/** A photo's metadata; the image and its thumbnail are stored apart under its id. */
export const photoSchema = z.object({
  caption: z.string().max(CAPTION_MAX_LENGTH),
  date: fuzzyDateSchema.nullable(),
  /** `null` until someone frames it: centred. Photos stored before framing existed read as `null`. */
  framing: photoFramingSchema.nullable().default(null),
  id: entityIdSchema,
  /** The person the photo belongs to, `null` for a group or a place. */
  personId: entityIdSchema.nullable()
})
export type Photo = z.infer<typeof photoSchema>

export const photoFieldsSchema = photoSchema
  .omit({ id: true })
  // Without the default, or a partial edit would read as one that also clears the framing.
  .extend({ framing: photoFramingSchema.nullable() })
  .partial()
export type PhotoFields = z.infer<typeof photoFieldsSchema>

import { z } from 'zod'

import { entityIdSchema } from './entity-id.ts'
import { inkSchema } from './ink.ts'
import { occurrenceSchema } from './occurrence.ts'

export const NAME_MAX_LENGTH = 200
const NOTES_MAX_LENGTH = 20_000

/** Farther than any drawing reaches: keeps a stray number from stretching the canvas out of sight. */
const PLACE_LIMIT = 1_000_000

/** Where a person's card stands when the family arranges its tree by hand: its top-left corner, among rows as far apart as the tidy tree’s. */
export const personPlaceSchema = z.object({
  x: z.int().min(-PLACE_LIMIT).max(PLACE_LIMIT),
  y: z.int().min(-PLACE_LIMIT).max(PLACE_LIMIT)
})
export type PersonPlace = z.infer<typeof personPlaceSchema>

export const SEXES = ['female', 'male', 'unknown'] as const

export const personSchema = z.object({
  birth: occurrenceSchema.nullable(),
  /** The surname at birth, when it differs from the one in use. */
  birthSurname: z.string().max(NAME_MAX_LENGTH).nullable(),
  /** `null` while no death is known; a death with no date nor place says the person died, details unknown. */
  death: occurrenceSchema.nullable(),
  givenNames: z.string().max(NAME_MAX_LENGTH),
  id: entityIdSchema,
  /** The colour chosen for them; `null` follows whoever they hang from, else their branch. */
  ink: inkSchema.nullable().default(null),
  /** `null` lets the dates decide whether the person is living; a boolean overrides them. */
  livingOverride: z.boolean().nullable(),
  notes: z.string().max(NOTES_MAX_LENGTH),
  /** `null` until someone moves people by hand; people recorded before that was possible have none. */
  place: personPlaceSchema.nullable().default(null),
  portraitPhotoId: entityIdSchema.nullable(),
  sex: z.enum(SEXES),
  surname: z.string().max(NAME_MAX_LENGTH)
})
export type Person = z.infer<typeof personSchema>

/** What an edit may change on a person: everything but the id. */
export const personFieldsSchema = personSchema
  .omit({ id: true })
  // Without the defaults, or a partial edit would read as one that also clears the colour and the place.
  .extend({
    ink: inkSchema.nullable(),
    place: personPlaceSchema.nullable()
  })
  .partial()
export type PersonFields = z.infer<typeof personFieldsSchema>

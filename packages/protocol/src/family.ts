import { z } from 'zod'

import { ROLES } from './access.ts'
import { entityIdSchema } from './entity-id.ts'
import { filiationSchema } from './filiation.ts'
import { lifeEventSchema } from './life-event.ts'
import { personSchema } from './person.ts'
import { photoSchema } from './photo.ts'
import { unionSchema } from './union.ts'

const FAMILY_NAME_MAX_LENGTH = 200

const startingPersonIdsSchema = z.array(entityIdSchema).max(2)

/** What the keeper decides for the whole family. */
export const familySettingsSchema = z.object({
  /** Whether the read-only link hides living people's exact birth date, notes and photos. */
  hidesLivingFromReaders: z.boolean(),
  name: z.string().trim().min(1).max(FAMILY_NAME_MAX_LENGTH),
  /** The couple, or the person alone, the whole tree starts from; empty lets Arbor choose, as for a family stored before the choice existed. */
  startingPersonIds: startingPersonIdsSchema.default([])
})
export type FamilySettings = z.infer<typeof familySettingsSchema>

/** What an edit may change in the settings. */
export const familySettingsChangesSchema = familySettingsSchema
  // Without the default, or a change of name would read as one that also clears the starting couple.
  .extend({ startingPersonIds: startingPersonIdsSchema })
  .partial()

/** A family's whole current state, as its change log leaves it. */
export const familySnapshotSchema = z.object({
  binnedPersonIds: z.array(entityIdSchema),
  events: z.array(lifeEventSchema),
  filiations: z.array(filiationSchema),
  persons: z.array(personSchema),
  photos: z.array(photoSchema),
  unions: z.array(unionSchema)
})
export type FamilySnapshot = z.infer<typeof familySnapshotSchema>

/** A family as one link sees it: what the role may read, at a revision of the log. */
export const familyResponseSchema = z.object({
  family: familySnapshotSchema,
  revision: z.int().min(0),
  role: z.enum(ROLES),
  settings: familySettingsSchema
})
export type FamilyResponse = z.infer<typeof familyResponseSchema>

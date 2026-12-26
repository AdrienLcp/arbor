import type { EntityId } from '@arbor/protocol/entity-id'
import type { Ink } from '@arbor/protocol/ink'

import { inksOf } from './family-people'
import { usePreviewedFamily } from './ink-preview-provider'

/** The colour of everyone's sticker in the open family. */
export const useFamilyInks = (): ReadonlyMap<EntityId, Ink> => {
  return inksOf(usePreviewedFamily())
}

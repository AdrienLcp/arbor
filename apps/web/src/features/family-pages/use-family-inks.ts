import type { EntityId } from '@arbor/protocol/entity-id'
import type { Ink } from '@arbor/protocol/ink'

import { useOpenFamily } from './family-loader'
import { inksOf } from './family-people'

/** The colour of everyone's sticker in the open family. */
export const useFamilyInks = (): ReadonlyMap<EntityId, Ink> => {
  const { family: response } = useOpenFamily()
  return inksOf(response.family)
}

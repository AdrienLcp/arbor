import type { EntityId } from '@arbor/protocol/entity-id'
import type { Union } from '@arbor/protocol/union'

/** A couple, or a person with no partner in the tree, the whole tree may start from. */
export type StartingChoice = {
  id: EntityId
  personIds: readonly [EntityId] | readonly [EntityId, EntityId]
}

/** Every couple of the tree once, then whoever has no partner in it. */
export const startingChoices = ({
  personIds,
  unions
}: {
  /** The people out of the bin. */
  personIds: readonly EntityId[]
  unions: readonly Union[]
}): StartingChoice[] => {
  const inTree = new Set(personIds)
  const couples = unions.flatMap(
    ({ id, partnerIds: [first, second] }): StartingChoice[] =>
      second !== null && inTree.has(first) && inTree.has(second)
        ? [{ id, personIds: [first, second] }]
        : []
  )
  const paired = new Set(couples.flatMap((couple) => [...couple.personIds]))
  return [
    ...couples,
    ...personIds
      .filter((id) => !paired.has(id))
      .map((id): StartingChoice => ({ id, personIds: [id] }))
  ]
}

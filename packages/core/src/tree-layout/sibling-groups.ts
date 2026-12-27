import type { EntityId } from '@arbor/protocol/entity-id'

import type { FamilyLineage } from './family-lineage'

export type SiblingGroup = {
  childIds: readonly EntityId[]
  parentIds: readonly EntityId[]
}

/** The brothers and sisters of each couple, or lone parent. */
export const siblingGroupsOf = (
  lineage: FamilyLineage,
  ids: readonly EntityId[]
): SiblingGroup[] =>
  [
    ...Map.groupBy(ids, (id) =>
      [...new Set(lineage.parentLinksOf(id).map(({ parentId }) => parentId))]
        .toSorted()
        .join(' ')
    )
  ]
    .filter(([parents]) => parents !== '')
    .map(([, childIds]) => ({
      childIds,
      parentIds: [
        ...new Set(
          childIds.flatMap((id) =>
            lineage.parentLinksOf(id).map(({ parentId }) => parentId)
          )
        )
      ]
    }))

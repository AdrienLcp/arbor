import type { EntityId } from '@arbor/protocol/entity-id'

import type { FamilyState } from '@arbor/core/family/family-state'
import { layoutAroundPerson } from '@arbor/core/tree-layout/layout-around-person'
import { layoutWholeFamily } from '@arbor/core/tree-layout/layout-whole-family'
import type { TreeLayout } from '@arbor/core/tree-layout/tree-layout'

/**
 * What the tree shows:
 * - `'around'` — the focus person's whole lineage: every ancestor above, every descendant below
 * - `'whole'` — the family as a descendancy from its starting couple's line, or its widest founder, the families of those who married in over them
 * - `'generations'` — the whole family, a tinted band under each generation
 * - `'list'` — the whole family as nested lists, the drawing's accessible twin
 * - `'spread'` — on a phone only, the focus person's page: one generation spread at a time
 */
export type TreeScope = 'around' | 'generations' | 'list' | 'spread' | 'whole'

export type TreeView = {
  /** The person the tree turns around, the one the canvas centres on. */
  focusId: EntityId
  scope: TreeScope
}

/** The layout a view draws; a focus person since binned falls back to the whole family. */
export const layoutOfView = (
  family: FamilyState,
  { focusId, scope }: TreeView,
  startingPersonIds: readonly EntityId[]
): TreeLayout => {
  if (scope !== 'around') {
    return layoutWholeFamily(family, startingPersonIds)
  }

  const around = layoutAroundPerson(family, {
    focusId,
    generationsDown: Number.POSITIVE_INFINITY,
    generationsUp: Number.POSITIVE_INFINITY
  })

  return around.status === 'success'
    ? around.data
    : layoutWholeFamily(family, startingPersonIds)
}

/** Whether a person is drawn in the tree: recorded, and not in the bin. */
export const isInTree = (family: FamilyState, personId: EntityId): boolean =>
  family.persons.has(personId) && !family.binnedPersonIds.has(personId)

/** Who the tree turns around on arrival: the visitor when they are in it, else the starting couple, else the top of the whole family. */
export const firstFocusId = ({
  family,
  me,
  startingPersonIds
}: {
  family: FamilyState
  me: EntityId | null
  startingPersonIds: readonly EntityId[]
}): EntityId | null => {
  const arrivalId = [me, ...startingPersonIds].find(
    (id) => id !== null && isInTree(family, id)
  )
  if (arrivalId) return arrivalId

  const root = layoutWholeFamily(family).cards.find(
    (card) => card.kind === 'person'
  )

  return root?.kind === 'person' ? root.personId : null
}

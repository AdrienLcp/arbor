import type { EntityId } from '@arbor/protocol/entity-id'

import type { FamilyState } from '@arbor/core/family/family-state'
import {
  arrangementOf,
  isArranged,
  layoutArrangement
} from '@arbor/core/tree-layout/arrangement'
import { compactLayout } from '@arbor/core/tree-layout/compact-layout'
import { layoutAroundPerson } from '@arbor/core/tree-layout/layout-around-person'
import { layoutWholeFamily } from '@arbor/core/tree-layout/layout-whole-family'
import type { TreeLayout } from '@arbor/core/tree-layout/tree-layout'

/** How many generations a line goes back or down; `'all'` follows it to its end. */
export type PrintDepth = 'all' | 2 | 3 | 4 | 5
export const PRINT_DEPTHS = [
  2,
  3,
  4,
  5,
  'all'
] as const satisfies readonly PrintDepth[]
export const DEFAULT_PRINT_DEPTH: PrintDepth = 3

/** Who goes on the sheet: the whole family, or one person's line upwards or downwards. */
export type PrintScope =
  | { kind: 'whole' }
  | { depth: PrintDepth; kind: 'ancestors' | 'descendants'; personId: EntityId }

const generationsOf = (depth: PrintDepth): number =>
  depth === 'all' ? Number.POSITIVE_INFINITY : depth

type PrintLayoutOptions = {
  /** Without photos: stickers carry no art, only their words. */
  isCompact: boolean
  startingPersonIds: readonly EntityId[]
}

/** The whole family as everyone sees it: where people were moved by hand, else the tidy tree. */
const layoutOfEveryone = (
  family: FamilyState,
  { isCompact, startingPersonIds }: PrintLayoutOptions
): TreeLayout => {
  if (isArranged(family)) {
    return layoutArrangement(arrangementOf(family, startingPersonIds), {
      isCompact
    })
  }
  const layout = layoutWholeFamily(family, startingPersonIds)
  return isCompact ? compactLayout(layout) : layout
}

/** The layout a scope prints; a person since binned falls back to the whole family. */
export const layoutOfPrintScope = (
  family: FamilyState,
  scope: PrintScope,
  options: PrintLayoutOptions
): TreeLayout => {
  if (scope.kind === 'whole') return layoutOfEveryone(family, options)

  const generations = generationsOf(scope.depth)
  const line = layoutAroundPerson(family, {
    focusId: scope.personId,
    generationsDown: scope.kind === 'descendants' ? generations : 0,
    generationsUp: scope.kind === 'ancestors' ? generations : 0
  })

  if (line.status !== 'success') return layoutOfEveryone(family, options)
  return options.isCompact ? compactLayout(line.data) : line.data
}

import type { EntityId } from '@arbor/protocol/entity-id'

import { drawsPartner, pathToBlock } from './block-path'
import {
  type DescendancyBlock,
  descendancyBlocks,
  type RowEnd,
  type RowEnds
} from './descendancy-blocks'
import type { FamilyLineage } from './family-lineage'
import type { HangingTree, TreeDrawing } from './hung-tree'
import { arrangeDescendancy } from './layout-descendancy'

const EVERY_GENERATION = Number.POSITIVE_INFINITY

/** A founder's descendancy, and hanging over it the families of those who married in. */
export type FamilyTree = {
  drawnBefore: ReadonlySet<EntityId>
  hung: readonly HungFamilyTree[]
  rootId: EntityId
}

type HungFamilyTree = FamilyTree & { hostId: EntityId; side: RowEnd }

const blocksOf = (
  lineage: FamilyLineage,
  tree: FamilyTree | HungFamilyTree
): DescendancyBlock =>
  descendancyBlocks({
    depth: EVERY_GENERATION,
    drawnBefore: tree.drawnBefore,
    hostId: 'hostId' in tree ? tree.hostId : null,
    lineage,
    rootId: tree.rootId
  })

const OPPOSITE = { left: 'right', right: 'left' } as const

/**
 * Who must stand at an end of their row for the hung trees' lines to reach
 * their hosts: the host beside their partner, and whoever leads down to them
 * from the hung tree's own top row.
 */
const rowEndsFor = ({
  hanging,
  root,
  tree
}: {
  hanging: readonly HangingTree[]
  root: DescendancyBlock
  tree: FamilyTree | HungFamilyTree
}): RowEnds => {
  const rowEnds = new Map<EntityId, RowEnd>()
  const place = (personId: EntityId, end: RowEnd) => {
    if (!rowEnds.has(personId)) rowEnds.set(personId, end)
  }
  if ('hostId' in tree) {
    const path = pathToBlock(root, ({ personId }) => personId === tree.hostId)
    for (const { personId } of path) place(personId, OPPOSITE[tree.side])
  }
  for (const { hostId, side, topGeneration } of hanging) {
    place(hostId, side)
    for (const { generation, personId } of pathToBlock(
      root,
      drawsPartner(hostId)
    )) {
      if (generation > topGeneration) place(personId, side)
    }
  }
  return rowEnds
}

/** Draws the tree and all that hangs over it, `null` when some of it finds no readable place. */
export const arrangeFamilyTree = (
  lineage: FamilyLineage,
  tree: FamilyTree | HungFamilyTree
): ((hostReach: number) => TreeDrawing) | null => {
  const hanging: HangingTree[] = []
  for (const hungTree of tree.hung) {
    const draw = arrangeFamilyTree(lineage, hungTree)
    if (draw === null) return null
    hanging.push({
      draw,
      hostId: hungTree.hostId,
      side: hungTree.side,
      topGeneration: Math.min(
        ...draw(0).cards.map(({ generation }) => generation)
      )
    })
  }
  return arrangeDescendancy({
    depth: EVERY_GENERATION,
    drawnBefore: tree.drawnBefore,
    hostId: 'hostId' in tree ? tree.hostId : null,
    hung: hanging,
    lineage,
    rootId: tree.rootId,
    rowEnds: rowEndsFor({ hanging, root: blocksOf(lineage, tree), tree })
  })
}

/** The side that keeps brothers and sisters eldest first, before the one that may not. */
const sidesToTry = (path: readonly DescendancyBlock[], hostId: EntityId) => {
  const block = path.at(-1)
  const parent = path.at(-2)
  const siblings = parent?.childBlocks ?? []
  const hostIndex =
    block?.slots.findIndex(
      (slot) => slot.kind === 'person' && slot.personId === hostId
    ) ?? 0
  const isAlreadyLast =
    siblings.length > 1
      ? siblings.at(-1) === block
      : hostIndex > (block?.selfSlotIndex ?? 0)
  return isAlreadyLast
    ? (['right', 'left'] as const)
    : (['left', 'right'] as const)
}

/** Every way to hang `added` over `hostId`, wherever the tree or one hung over it draws them; none when they are not a partner in it. */
export const waysToHang = ({
  added,
  hostId,
  lineage,
  tree
}: {
  added: FamilyTree
  hostId: EntityId
  lineage: FamilyLineage
  tree: FamilyTree
}): readonly FamilyTree[] => {
  const hangIn = <Tree extends FamilyTree>(onto: Tree): readonly Tree[] => {
    const path = pathToBlock(blocksOf(lineage, onto), drawsPartner(hostId))
    if (path.length > 0) {
      return sidesToTry(path, hostId).map((side) => ({
        ...onto,
        hung: [...onto.hung, { ...added, hostId, side }]
      }))
    }
    return onto.hung.flatMap((hungTree, index) =>
      hangIn(hungTree).map((replaced) => ({
        ...onto,
        hung: onto.hung.with(index, replaced)
      }))
    )
  }
  return hangIn(tree)
}

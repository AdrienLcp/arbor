import { Result } from '@adrienlcp/result'

import type { EntityId } from '@arbor/protocol/entity-id'
import type { Filiation } from '@arbor/protocol/filiation'

import { requireActivePerson } from '../family/active-person'
import type { FamilyState } from '../family/family-state'
import { type BlockSlot, slotCards } from './block-slots'
import { descentPath, siblingBarY, unionPath } from './connector-paths'
import { type FamilyLineage, familyLineage } from './family-lineage'
import { layoutDescendancy } from './layout-descendancy'
import { tidyTree } from './tidy-tree'
import type { TreeConnector, TreeLayout, TreePoint } from './tree-layout'
import {
  CARD_HEIGHT,
  CARD_WIDTH,
  rowY,
  slotLeft,
  slotsWidth
} from './tree-metrics'

/** The parents of one person side by side, above their own parents in turn. */
type ParentCouple = {
  childId: EntityId
  /** The child's filiations to the parents of the couple. */
  filiations: readonly Filiation[]
  generation: number
  parents: readonly ParentCouple[]
  slots: readonly BlockSlot[]
}

const parentCouple = ({
  childId,
  drawn,
  generationsLeft,
  lineage
}: {
  childId: EntityId
  drawn: Set<EntityId>
  generationsLeft: number
  lineage: FamilyLineage
}): ParentCouple | null => {
  const filiations = lineage.parentLinksOf(childId)
  if (generationsLeft === 0 || filiations.length === 0) return null

  const parentIds = [...new Set(filiations.map(({ parentId }) => parentId))]
  const slots = parentIds.map((personId): BlockSlot => {
    const isRepeated = drawn.has(personId)
    drawn.add(personId)
    return { isRepeated, personId }
  })
  return {
    childId,
    filiations,
    generation: Math.max(...parentIds.map(lineage.generationOf)),
    parents: slots.flatMap((slot) =>
      !slot.isRepeated
        ? (parentCouple({
            childId: slot.personId,
            drawn,
            generationsLeft: generationsLeft - 1,
            lineage
          }) ?? [])
        : []
    ),
    slots
  }
}

const unionBetween = (
  lineage: FamilyLineage,
  [first, second]: readonly [BlockSlot, BlockSlot]
) =>
  lineage
    .unionsOf(first.personId)
    .find(({ partnerIds }) => partnerIds.includes(second.personId)) ?? null

const layoutAncestors = ({
  focusCenter,
  lineage,
  root
}: {
  focusCenter: TreePoint
  lineage: FamilyLineage
  root: ParentCouple
}): TreeLayout => {
  const tree = tidyTree({ childrenOf: ({ parents }) => parents, root })
  const shift = focusCenter.x - tree.x
  const leftOf = (node: typeof tree) =>
    node.x + shift - slotsWidth(node.data.slots.length) / 2

  const nodes = tree.descendants()
  const cards = nodes.flatMap((node) =>
    slotCards({
      blockKey: `parents-of:${node.data.childId}`,
      left: leftOf(node),
      lineage,
      slots: node.data.slots,
      y: rowY(node.data.generation)
    })
  )

  const childTopCenter = (node: typeof tree): TreePoint => {
    if (node.parent === null) return focusCenter
    const index = node.parent.data.slots.findIndex(
      (slot) => slot.personId === node.data.childId
    )
    return {
      x: slotLeft({ index, left: leftOf(node.parent) }) + CARD_WIDTH / 2,
      y: rowY(node.parent.data.generation)
    }
  }

  const connectors = nodes.flatMap((node): TreeConnector[] => {
    const left = leftOf(node)
    const y = rowY(node.data.generation)
    const pairs = node.data.slots.flatMap((slot, index) => {
      const next = node.data.slots[index + 1]
      return next === undefined ? [] : [{ index, slots: [slot, next] as const }]
    })
    const unions = pairs.map(({ index, slots }) => ({
      path: unionPath({
        areNeighbours: true,
        firstLeft: slotLeft({ index, left }),
        secondLeft: slotLeft({ index: index + 1, left }),
        stagger: 0,
        y
      }),
      union: unionBetween(lineage, slots)
    }))
    // A parent alone: the line leaves from their own card.
    const anchor = unions[0]?.path.anchor ?? {
      x: slotLeft({ index: 0, left }) + CARD_WIDTH / 2,
      y: y + CARD_HEIGHT
    }

    return [
      ...unions.map(
        ({ path, union }): TreeConnector => ({
          kind: 'union',
          points: path.points,
          union
        })
      ),
      {
        childId: node.data.childId,
        filiations: node.data.filiations,
        kind: 'descent',
        points: descentPath({
          anchor,
          barY: siblingBarY({ stagger: 0, y }),
          child: childTopCenter(node)
        })
      }
    ]
  })

  return { cardHeight: CARD_HEIGHT, cards, connectors }
}

/**
 * An hourglass around one person: their ancestors above, `generationsUp`
 * deep, and their descendants below, `generationsDown` deep, partners beside
 * everyone of their line.
 */
export const layoutAroundPerson = (
  family: FamilyState,
  {
    focusId,
    generationsDown,
    generationsUp
  }: { focusId: EntityId; generationsDown: number; generationsUp: number }
): Result<TreeLayout, 'person_binned' | 'person_not_found'> => {
  const focus = requireActivePerson(family, focusId)
  if (focus.status === 'failure') return focus

  const lineage = familyLineage(family)
  const below = layoutDescendancy({
    depth: generationsDown,
    lineage,
    rootId: focusId
  })
  const focusCard = below.cards.find((card) => card.personId === focusId)
  const drawn = new Set(below.cards.map(({ personId }) => personId))
  const parents = parentCouple({
    childId: focusId,
    drawn,
    generationsLeft: generationsUp,
    lineage
  })
  if (parents === null || focusCard === undefined) return Result.success(below)

  const above = layoutAncestors({
    focusCenter: { x: focusCard.x + CARD_WIDTH / 2, y: focusCard.y },
    lineage,
    root: parents
  })
  return Result.success({
    cardHeight: CARD_HEIGHT,
    cards: [...above.cards, ...below.cards],
    connectors: [...above.connectors, ...below.connectors]
  })
}

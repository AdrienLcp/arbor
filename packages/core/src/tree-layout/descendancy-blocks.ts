import type { EntityId } from '@arbor/protocol/entity-id'
import type { Filiation } from '@arbor/protocol/filiation'
import type { Union } from '@arbor/protocol/union'

import type { BlockSlot } from './block-slots'
import type { FamilyLineage } from './family-lineage'

/** Which end of their row someone stands at. */
export type RowEnd = 'left' | 'right'
export type RowEnds = ReadonlyMap<EntityId, RowEnd>

export type ChildBranch = {
  block: DescendancyBlock
  /** The child's filiations to the two parents of the group. */
  filiations: readonly Filiation[]
}

/** The children a person had with one partner, or raised with no other parent recorded. */
export type PartnerGroup = {
  children: readonly ChildBranch[]
  /** `null` when no other parent is recorded: the children hang from the person alone. */
  partnerSlotIndex: number | null
  /** `null` when the parents never formed a recorded union. */
  union: Union | null
}

/**
 * A relative by descent and their partners side by side — the first partner
 * on the left, later ones on the right — with each child under the
 * couple it came from, or under the only parent it has. Groups follow the
 * slots, left to right.
 */
export type DescendancyBlock = {
  /** Every group's children, left to right. */
  childBlocks: readonly DescendancyBlock[]
  generation: number
  groups: readonly PartnerGroup[]
  personId: EntityId
  selfSlotIndex: number
  slots: readonly BlockSlot[]
}

type GroupDraft = {
  children: { childId: EntityId; filiations: Filiation[] }[]
  partnerId: EntityId | null
  union: Union | null
}

const RANK_OF = { left: 0, right: 2 } as const
const RANK_BETWEEN = 1

/** The same order, with whoever has an end of the row to stand at moved there. */
const withRowEnds = <Item>({
  idOf,
  items,
  rowEnds
}: {
  idOf: (item: Item) => EntityId | null
  items: readonly Item[]
  rowEnds: RowEnds
}) => {
  const rankOf = (item: Item) => {
    const id = idOf(item)
    const end = id === null ? undefined : rowEnds.get(id)
    return end === undefined ? RANK_BETWEEN : RANK_OF[end]
  }
  return items.toSorted((left, right) => rankOf(left) - rankOf(right))
}

type BuiltBlock = {
  block: DescendancyBlock
  /** Whether the block draws anyone not in `drawnBefore`, itself or below. */
  bringsSomeoneNew: boolean
}

/**
 * `rootId`'s descendants down to `depth` generations, each person drawn once.
 * Someone in `drawnBefore` — already in another tree of the same canvas — is
 * drawn as a repeat, and below a repeat only the branches leading to someone
 * new are kept: the bride stands under her parents, without her children
 * again. `hostId`, whose own family another tree draws, stands alone.
 */
export const descendancyBlocks = ({
  depth,
  drawnBefore = new Set(),
  hostId = null,
  lineage,
  rootId,
  rowEnds = new Map()
}: {
  depth: number
  drawnBefore?: ReadonlySet<EntityId>
  hostId?: EntityId | null
  lineage: FamilyLineage
  rootId: EntityId
  rowEnds?: RowEnds
}): DescendancyBlock => {
  const drawn = new Set<EntityId>()

  const groupsOf = (personId: EntityId, withChildren: boolean) => {
    const groups: GroupDraft[] = lineage.unionsOf(personId).map((union) => ({
      children: [],
      partnerId: union.partnerIds.find((id) => id !== personId) ?? null,
      union
    }))
    if (!withChildren) return groups

    const groupWith = (otherParentIds: readonly EntityId[]): GroupDraft => {
      const existing = groups.find((group) =>
        group.partnerId === null
          ? otherParentIds.length === 0
          : otherParentIds.includes(group.partnerId)
      )
      if (existing !== undefined) return existing
      const added = {
        children: [],
        partnerId: otherParentIds.at(0) ?? null,
        union: null
      }
      groups.push(added)
      return added
    }

    for (const link of lineage.childLinksOf(personId)) {
      if (drawn.has(link.childId)) continue
      drawn.add(link.childId)
      const otherLinks = lineage
        .parentLinksOf(link.childId)
        .filter(({ parentId }) => parentId !== personId)
      const group = groupWith(otherLinks.map(({ parentId }) => parentId))
      group.children.push({
        childId: link.childId,
        filiations: [
          link,
          ...otherLinks.filter(({ parentId }) => parentId === group.partnerId)
        ]
      })
    }
    return groups
  }

  const blockOf = (personId: EntityId, depthLeft: number): BuiltBlock => {
    const isRepeated = drawnBefore.has(personId)
    drawn.add(personId)
    const groups = personId === hostId ? [] : groupsOf(personId, depthLeft > 0)
    const known = withRowEnds({
      idOf: (group: GroupDraft) => group.partnerId,
      items: groups.filter((group) => group.partnerId !== null),
      rowEnds
    })
    const atRightEnd = known.filter(
      ({ partnerId }) =>
        partnerId !== null && rowEnds.get(partnerId) === 'right'
    )
    const others = known.filter((group) => !atRightEnd.includes(group))
    const alone = groups.filter((group) => group.partnerId === null)
    const ordered = [
      ...others.slice(0, 1),
      null,
      ...alone,
      ...others.slice(1),
      ...atRightEnd
    ]

    const partnerSlots = ordered.map((group): BlockSlot | null => {
      if (group === null || group.partnerId === null) return null
      const isPartnerRepeated =
        drawn.has(group.partnerId) || drawnBefore.has(group.partnerId)
      drawn.add(group.partnerId)
      return {
        isRepeated: isPartnerRepeated,
        personId: group.partnerId
      }
    })

    const columns = ordered.map((group, slotIndex) => {
      if (group === null) return null
      const children = withRowEnds({
        idOf: ({ childId }: GroupDraft['children'][number]) => childId,
        items: group.children,
        rowEnds
      })
        .map(({ childId, filiations }) => ({
          built: blockOf(childId, depthLeft - 1),
          filiations
        }))
        .filter(({ built }) => !isRepeated || built.bringsSomeoneNew)
      const partnerSlot = partnerSlots[slotIndex] ?? null
      const isKept =
        (!isRepeated && partnerSlot !== null) ||
        children.length > 0 ||
        (partnerSlot !== null && !partnerSlot.isRepeated)
      return isKept ? { children, partnerSlot, union: group.union } : undefined
    })
    const kept = columns.filter((column) => column !== undefined)

    const slots: BlockSlot[] = []
    let selfSlotIndex = 0
    const keptGroups = kept.flatMap((column): PartnerGroup[] => {
      if (column === null) {
        selfSlotIndex = slots.push({ isRepeated, personId }) - 1
        return []
      }
      const { children, partnerSlot, union } = column
      return [
        {
          children: children.map(({ built, filiations }) => ({
            block: built.block,
            filiations
          })),
          partnerSlotIndex:
            partnerSlot === null ? null : slots.push(partnerSlot) - 1,
          union
        }
      ]
    })

    return {
      block: {
        childBlocks: keptGroups.flatMap(({ children }) =>
          children.map(({ block }) => block)
        ),
        generation: lineage.generationOf(personId),
        groups: keptGroups,
        personId,
        selfSlotIndex,
        slots
      },
      bringsSomeoneNew: !isRepeated || kept.length > 1
    }
  }

  return blockOf(rootId, depth).block
}

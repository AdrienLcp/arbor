import type { EntityId } from '@arbor/protocol/entity-id'

import type { TreeCard, TreeConnector, TreePoint } from './tree-layout'
import { CARD_WIDTH } from './tree-metrics'

/** A couple, or a lone parent, drawn a second time over children who stand far from the first. */
export type RepeatedParents = {
  cards: readonly TreeCard[]
  childIds: ReadonlySet<EntityId>
}

/** Crossing this many other families' lines, a child's line no longer reads as theirs. */
const LINES_TOO_MANY = 3
/** Parents further aside than this from the child they stay with have no place of their own to copy. */
const FURTHEST_ASIDE = 4 * CARD_WIDTH

type Descent = Extract<TreeConnector, { kind: 'descent' }>
type Child = { card: TreeCard; descent: Descent }

const parentIdsOf = ({ filiations }: Descent): EntityId[] =>
  [...new Set(filiations.map(({ parentId }) => parentId))].toSorted()

const areOverlapping = (
  first: TreePoint,
  second: TreePoint,
  cardHeight: number
) =>
  Math.abs(first.x - second.x) < CARD_WIDTH &&
  Math.abs(first.y - second.y) < cardHeight

/**
 * Two sisters married into two far branches would be joined by one line
 * across everyone between them. Their parents stay over the nearest one and
 * are drawn again over the other, as a paper tree does, wherever there is room.
 */
export const repeatedParents = ({
  cardHeight,
  cards,
  connectors
}: {
  cardHeight: number
  cards: readonly TreeCard[]
  connectors: readonly TreeConnector[]
}): RepeatedParents[] => {
  const cardOf = new Map(cards.map((card) => [card.personId, card]))
  const descents = connectors.filter(
    (connector) => connector.kind === 'descent'
  )
  const families = Map.groupBy(descents, (descent) =>
    parentIdsOf(descent).join(' ')
  )
  const repeated: RepeatedParents[] = []

  const linesBetween = (family: readonly Descent[], from: Child, to: Child) => {
    const barY = from.descent.points[0]?.y ?? 0
    const [left, right] = [from.card.x, to.card.x].toSorted((a, b) => a - b)
    return descents.filter((descent) => {
      const [top, bottom] = descent.points
      if (family.includes(descent) || !top || !bottom) return false
      const x = top.x - CARD_WIDTH / 2
      return (
        x > (left ?? 0) &&
        x < (right ?? 0) &&
        Math.min(top.y, bottom.y) <= barY &&
        Math.max(top.y, bottom.y) >= barY
      )
    }).length
  }

  for (const family of families.values()) {
    const [first] = family
    if (first === undefined || family.length < 2) continue
    const parents = parentIdsOf(first).flatMap((id) => cardOf.get(id) ?? [])
    const middle =
      parents.reduce((total, { x }) => total + x, 0) / parents.length
    const children = family
      .flatMap((descent): Child[] => {
        const card = cardOf.get(descent.childId)
        return card === undefined ? [] : [{ card, descent }]
      })
      .toSorted(
        (one, other) =>
          Math.abs(one.card.x - middle) - Math.abs(other.card.x - middle)
      )
    const [home] = children
    if (home === undefined || Math.abs(home.card.x - middle) > FURTHEST_ASIDE)
      continue

    for (const side of [-1, 1]) {
      let previous = home
      /** The far children the parents are being repeated for, `null` while still by the parents themselves. */
      let group: { childIds: Set<EntityId>; lead: Child } | null = null
      const groups: { childIds: Set<EntityId>; lead: Child }[] = []
      for (const child of children) {
        if (Math.sign(child.card.x - home.card.x) !== side) continue
        if (linesBetween(family, previous, child) >= LINES_TOO_MANY) {
          group = { childIds: new Set(), lead: child }
          groups.push(group)
        }
        group?.childIds.add(child.card.personId)
        previous = child
      }
      for (const { childIds, lead } of groups) {
        const copies = parents.map((parent) => ({
          ...parent,
          isRepeated: true,
          key: `${parent.key}~${lead.card.key}`,
          x: parent.x - home.card.x + lead.card.x,
          y: parent.y - home.card.y + lead.card.y
        }))
        const taken = [...cards, ...repeated.flatMap((copy) => copy.cards)]
        const hasRoom = !copies.some((copy) =>
          taken.some((card) => areOverlapping(copy, card, cardHeight - 1))
        )
        if (hasRoom) repeated.push({ cards: copies, childIds })
      }
    }
  }
  return repeated
}

import type { EntityId } from '@arbor/protocol/entity-id'
import type { Filiation } from '@arbor/protocol/filiation'

import { type Couple, couplesOf } from '../relatives/couples'
import {
  BAR_DROP,
  BAR_STAGGER,
  BRACKET_RISE,
  descentX
} from './connector-paths'
import type { FamilyLineage } from './family-lineage'
import type { RepeatedParents } from './repeated-parents'
import type { TreeCard, TreeConnector, TreePoint } from './tree-layout'
import { CARD_WIDTH } from './tree-metrics'

/** Between the places two lines enter the top of one card: a child raised by two couples. */
const ENTRY_STEP = 20

const centerX = ({ x }: TreePoint) => x + CARD_WIDTH / 2

/** Whether another card stands on the straight line between two partners of one row. */
const isSomeoneBetween = ({
  cardHeight,
  cards,
  from,
  to
}: {
  cardHeight: number
  cards: readonly TreeCard[]
  from: TreePoint
  to: TreePoint
}) =>
  cards.some(
    ({ x, y }) =>
      x < to.x &&
      x + CARD_WIDTH > from.x &&
      y < from.y &&
      y + cardHeight > from.y
  )

/** The line between two partners wherever they stand, and the point their children hang from. */
const tieBetween = ({
  cardHeight,
  cards,
  first,
  second
}: {
  cardHeight: number
  cards: readonly TreeCard[]
  first: TreeCard
  second: TreeCard
}): { anchor: TreePoint; points: TreePoint[] } => {
  const [left, right] = first.x <= second.x ? [first, second] : [second, first]
  const gapAcross = right.x - left.x - CARD_WIDTH
  const gapDown = Math.abs(first.y - second.y) - cardHeight
  // Cards stuck together leave no gap: whichever way they are furthest apart tells how they stand.
  if (gapAcross > 0 || gapAcross > gapDown) {
    const from = { x: left.x + CARD_WIDTH, y: left.y + cardHeight / 2 }
    const to = { x: right.x, y: right.y + cardHeight / 2 }
    const middle = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 }
    if (left.y !== right.y) {
      return {
        anchor: middle,
        points: [from, { x: middle.x, y: from.y }, { x: middle.x, y: to.y }, to]
      }
    }
    if (!isSomeoneBetween({ cardHeight, cards, from, to })) {
      return { anchor: middle, points: [from, to] }
    }
    const top = left.y - BRACKET_RISE
    return {
      anchor: { x: centerX(second), y: second.y + cardHeight },
      points: [
        { x: centerX(left), y: left.y },
        { x: centerX(left), y: top },
        { x: centerX(right), y: top },
        { x: centerX(right), y: right.y }
      ]
    }
  }

  const [upper, lower] = first.y <= second.y ? [first, second] : [second, first]
  const from = { x: centerX(upper), y: upper.y + cardHeight }
  const to = { x: centerX(lower), y: lower.y }
  const middle = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 }
  return {
    anchor: middle,
    points:
      from.x === to.x
        ? [from, to]
        : [from, { x: from.x, y: middle.y }, { x: to.x, y: middle.y }, to]
  }
}

/** The height of a family's bar: at its usual drop under the parents, or halfway to a child who stands closer than that. */
const barUnder = ({
  childTops,
  parentsBottom,
  stagger
}: {
  childTops: readonly number[]
  parentsBottom: number
  stagger: number
}) => {
  const usual = parentsBottom + BAR_DROP + stagger * BAR_STAGGER
  const topsBelow = childTops.filter((top) => top > parentsBottom)
  return Math.min(usual, (parentsBottom + Math.min(...topsBelow)) / 2)
}

/** Where a child's line leaves the family's bar and enters their card: by the top under it, by the bottom above it, by the near side when the bar runs into the card. */
const descentPoints = ({
  barY,
  cardHeight,
  child,
  entry,
  stemX
}: {
  barY: number
  cardHeight: number
  child: TreeCard
  entry: number
  stemX: number
}): TreePoint[] => {
  const x = descentX({ childX: centerX(child) + entry * ENTRY_STEP, stemX })
  if (child.y >= barY) {
    return [
      { x, y: barY },
      { x, y: child.y }
    ]
  }
  if (child.y + cardHeight <= barY) {
    return [
      { x, y: barY },
      { x, y: child.y + cardHeight }
    ]
  }
  return [
    { x: stemX, y: barY },
    { x: stemX < centerX(child) ? child.x : child.x + CARD_WIDTH, y: barY }
  ]
}

/**
 * Every union and every filiation drawn once between cards standing
 * anywhere, so the lines follow whoever is moved. A child of two couples, a
 * step-child for one, hangs from both; one `repeated` parents stand over
 * hangs from those.
 */
export const arrangedConnectors = ({
  cardHeight,
  cards,
  lineage,
  repeated = []
}: {
  cardHeight: number
  cards: readonly TreeCard[]
  lineage: FamilyLineage
  repeated?: readonly RepeatedParents[]
}): TreeConnector[] => {
  const personCards = new Map<EntityId, TreeCard>(
    cards.map((card) => [card.personId, card])
  )
  const drawnUnionIds = new Set<EntityId>()
  const drawnFiliationIds = new Set<EntityId>()
  const entriesOf = new Map<EntityId, number>()

  const linesDown = ({
    hanging,
    parent,
    partner,
    stagger,
    tie
  }: {
    hanging: readonly {
      childId: EntityId
      filiations: readonly Filiation[]
    }[]
    parent: TreeCard
    partner: TreeCard | undefined
    stagger: number
    tie: { anchor: TreePoint } | null
  }): TreeConnector[] => {
    if (hanging.length === 0) return []

    const anchor = tie?.anchor ?? {
      x: centerX(parent),
      y: parent.y + cardHeight
    }
    const barY = barUnder({
      childTops: hanging.flatMap(
        ({ childId }) => personCards.get(childId)?.y ?? []
      ),
      parentsBottom: Math.max(parent.y, partner?.y ?? parent.y) + cardHeight,
      stagger
    })
    const descents = hanging.flatMap(({ childId, filiations }) => {
      const child = personCards.get(childId)
      if (child === undefined) return []
      const entry = entriesOf.get(childId) ?? 0
      entriesOf.set(childId, entry + 1)
      for (const { id } of filiations) drawnFiliationIds.add(id)
      return {
        childId,
        filiations,
        kind: 'descent' as const,
        points: descentPoints({
          barY,
          cardHeight,
          child,
          entry,
          stemX: anchor.x
        })
      }
    })
    const barXs = [
      anchor.x,
      ...descents.flatMap(({ points: [start] }) => start?.x ?? [])
    ]
    return [
      { kind: 'siblings', points: [anchor, { x: anchor.x, y: barY }] },
      {
        kind: 'siblings',
        points: [
          { x: Math.min(...barXs), y: barY },
          { x: Math.max(...barXs), y: barY }
        ]
      },
      ...descents
    ]
  }

  const repeatedOver = (couple: Couple, parentId: EntityId) => {
    const ids = new Set([parentId, couple.partnerId ?? parentId])
    return repeated.filter(
      (copy) =>
        copy.cards.length === ids.size &&
        copy.cards.every(({ personId }) => ids.has(personId))
    )
  }

  const connectorsOf = (
    parent: TreeCard,
    couple: Couple,
    stagger: number
  ): TreeConnector[] => {
    const allHanging = couple.children
      .map(({ childId, filiation, otherParentFiliations }) => ({
        childId,
        filiations: [
          filiation,
          ...otherParentFiliations.filter(
            ({ parentId }) => parentId === couple.partnerId
          )
        ]
      }))
      .filter(({ filiations }) =>
        filiations.some(({ id }) => !drawnFiliationIds.has(id))
      )
    const copies = repeatedOver(couple, parent.personId)
    const hanging = allHanging.filter(
      ({ childId }) => !copies.some(({ childIds }) => childIds.has(childId))
    )
    const isDrawnUnion =
      couple.union === null
        ? hanging.length === 0
        : drawnUnionIds.has(couple.union.id)
    if (couple.union !== null) drawnUnionIds.add(couple.union.id)

    const partner =
      couple.partnerId === null ? undefined : personCards.get(couple.partnerId)
    const tie =
      partner === undefined
        ? null
        : tieBetween({ cardHeight, cards, first: parent, second: partner })
    const union: TreeConnector[] =
      tie === null || isDrawnUnion
        ? []
        : [{ kind: 'union', points: tie.points, union: couple.union }]
    return [
      ...union,
      ...linesDown({ hanging, parent, partner, stagger, tie }),
      ...copies.flatMap(({ cards: [first, second], childIds }) => {
        const hangingFar = allHanging.filter(({ childId }) =>
          childIds.has(childId)
        )
        // Nothing left to hang: already drawn, from the other parent.
        if (first === undefined || hangingFar.length === 0) return []
        const copiedTie =
          second === undefined
            ? null
            : tieBetween({ cardHeight, cards, first, second })
        const copiedUnion: TreeConnector[] =
          copiedTie === null
            ? []
            : [
                {
                  isRepeated: true,
                  kind: 'union',
                  points: copiedTie.points,
                  union: couple.union
                }
              ]
        return [
          ...copiedUnion,
          ...linesDown({
            hanging: hangingFar,
            parent: first,
            partner: second,
            stagger,
            tie: copiedTie
          })
        ]
      })
    ]
  }

  return [...personCards.values()].flatMap((card) =>
    couplesOf(lineage, card.personId).flatMap((couple, index) =>
      connectorsOf(card, couple, index)
    )
  )
}

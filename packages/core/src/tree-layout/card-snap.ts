import type { EntityId } from '@arbor/protocol/entity-id'

import type { FamilyLineage } from './family-lineage'
import { MIN_GAP } from './make-room'
import { type SiblingGroup, siblingGroupsOf } from './sibling-groups'
import type { TreeCard, TreePoint } from './tree-layout'
import { CARD_WIDTH } from './tree-metrics'

/** How close to a place that suits it a held card is pulled there. */
const REACH = 10
/** How far a guide runs past the cards it lines up. */
const OVERRUN = 14
/** Paper between a row of cards and the guide drawn along it. */
const CLEARANCE = 12
/** The least between the middles of two people side by side with nobody pushed aside. */
const LEAST_APART = CARD_WIDTH + MIN_GAP

/** A line saying why a card stopped there: the axis it fell on, the edge it sticks to, or one of two equal distances. */
export type SnapGuide = {
  from: TreePoint
  kind: 'axis' | 'distance' | 'edge'
  to: TreePoint
}

export type SnapGuides = {
  /** What holds the card sideways. */
  across: readonly SnapGuide[]
  /** What holds it up or down. */
  down: readonly SnapGuide[]
}

export const NO_GUIDES: SnapGuides = { across: [], down: [] }

export type CardSnap = (point: TreePoint) => {
  guides: SnapGuides
  point: TreePoint
}

type Standing = (id: EntityId) => TreePoint

/** A place of the held card that centres it among its family. */
type Centre = { guidesAt: (standing: Standing) => SnapGuide[]; x: number }

const centreX = ({ x }: TreePoint) => x + CARD_WIDTH / 2

const middleOf = (values: readonly number[]) =>
  (Math.min(...values) + Math.max(...values)) / 2

const nearestWithinReach = <Target>(
  targets: readonly Target[],
  distanceTo: (target: Target) => number
): Target | undefined =>
  targets
    .filter((target) => distanceTo(target) <= REACH)
    .toSorted((first, second) => distanceTo(first) - distanceTo(second))[0]

const distancesAlong = (stops: readonly number[], y: number): SnapGuide[] =>
  stops.slice(1).flatMap((to, index) => {
    const from = stops[index] ?? to
    return from === to
      ? []
      : [{ from: { x: from, y }, kind: 'distance', to: { x: to, y } }]
  })

/** The line parents and children share, and the equal distances on either side of it. */
const stemGuides = (
  { childIds, parentIds }: SiblingGroup,
  { cardHeight, standing }: { cardHeight: number; standing: Standing }
): SnapGuide[] => {
  const parents = parentIds.map(standing)
  const children = childIds.map(standing)
  const stem = middleOf(parents.map(centreX))
  const ys = [...parents, ...children].map(({ y }) => y)
  const top = Math.min(...ys) - 2 * OVERRUN
  const bottom = Math.max(...ys) + cardHeight + 2 * OVERRUN
  const hasSiblings = children.length > 1
  const ends = (hasSiblings ? children : parents).map(centreX)
  return [
    { from: { x: stem, y: top }, kind: 'axis', to: { x: stem, y: bottom } },
    ...distancesAlong(
      [Math.min(...ends), stem, Math.max(...ends)],
      hasSiblings ? bottom - OVERRUN : top + OVERRUN
    )
  ]
}

const centresOf = ({
  card,
  cardHeight,
  comingIds,
  groups,
  standing
}: {
  card: TreeCard
  cardHeight: number
  comingIds: ReadonlySet<EntityId>
  groups: readonly SiblingGroup[]
  standing: Standing
}): Centre[] =>
  groups.flatMap((group): Centre[] => {
    const centreOf = (id: EntityId) => centreX(standing(id))
    const isComing = (id: EntityId) => comingIds.has(id)
    const isStaying = (id: EntityId) => !comingIds.has(id)
    const { childIds, parentIds } = group
    const comingParents = parentIds.filter(isComing)
    const comingChildren = childIds.filter(isComing)
    const overChildren = middleOf(childIds.map(centreOf))
    const underParents = middleOf(parentIds.map(centreOf))
    const stemAt = (x: number): Centre => ({
      guidesAt: (placed) => stemGuides(group, { cardHeight, standing: placed }),
      x
    })

    if (comingParents.length > 0 && comingChildren.length === 0) {
      if (comingParents.length === parentIds.length)
        return [stemAt(card.x + overChildren - underParents)]
      const [comingId] = comingParents
      const [stayingId] = parentIds.filter(isStaying)
      if (
        parentIds.length !== 2 ||
        comingId === undefined ||
        stayingId === undefined
      )
        return []
      const mirrored = 2 * overChildren - centreOf(stayingId)
      return Math.abs(mirrored - centreOf(stayingId)) < LEAST_APART
        ? []
        : [stemAt(card.x + mirrored - centreOf(comingId))]
    }
    if (comingParents.length > 0) return []
    if (comingChildren.length === childIds.length)
      return [stemAt(card.x + underParents - overChildren)]

    const [comingId] = comingChildren
    if (comingId === undefined || comingChildren.length > 1) return []
    const siblings = childIds
      .filter(isStaying)
      .toSorted((first, second) => centreOf(first) - centreOf(second))
    return siblings.slice(1).flatMap((right, index) => {
      const left = siblings[index]
      if (
        left === undefined ||
        centreOf(right) - centreOf(left) < 2 * LEAST_APART
      )
        return []
      const between = middleOf([centreOf(left), centreOf(right)])
      return [
        {
          guidesAt: (placed) => {
            const row = [left, comingId, right].map(placed)
            const bottom = Math.max(...row.map(({ y }) => y)) + cardHeight
            return distancesAlong(row.map(centreX), bottom + OVERRUN)
          },
          x: card.x + between - centreOf(comingId)
        }
      ]
    })
  })

/** From the closest card in line on one side to the closest on the other, the held card between them. */
const lineThrough = (at: number, inLine: readonly number[]) => {
  const before = inLine.filter((value) => value <= at)
  const after = inLine.filter((value) => value >= at)
  return {
    end: after.length === 0 ? at : Math.min(...after),
    start: before.length === 0 ? at : Math.max(...before)
  }
}

const edgeGuide = (
  { x, y }: TreePoint,
  { cardHeight, touched }: { cardHeight: number; touched: TreePoint }
): SnapGuide => {
  if (x === touched.x) {
    const edge = Math.max(y, touched.y)
    return {
      from: { x: x - OVERRUN, y: edge },
      kind: 'edge',
      to: { x: x + CARD_WIDTH + OVERRUN, y: edge }
    }
  }
  const edge = Math.max(x, touched.x)
  return {
    from: { x: edge, y: y - OVERRUN },
    kind: 'edge',
    to: { x: edge, y: y + cardHeight + OVERRUN }
  }
}

/**
 * Where a held card goes from the point the hand brings it to, and the guides
 * that say why. It is pulled right against a card it nearly touches, so a
 * couple can be stuck together; else over the middle of its children, under
 * the middle of its parents or half way between two brothers and sisters;
 * else into line with the closest row and column. Whoever comes along keeps
 * their distance, so a couple held together is centred as one.
 */
export const cardSnap = ({
  card,
  cardHeight,
  cards,
  comingIds,
  lineage
}: {
  card: TreeCard
  cardHeight: number
  /** Everyone where they stand as the card is taken. */
  cards: readonly TreeCard[]
  /** Everyone moving with the card, its own person included. */
  comingIds: ReadonlySet<EntityId>
  lineage: FamilyLineage
}): CardSnap => {
  const others = cards.filter(({ personId }) => !comingIds.has(personId))
  const standingCards = new Map(
    cards
      .filter(({ isRepeated }) => !isRepeated)
      .map((standing) => [standing.personId, standing])
  )
  const standing: Standing = (id) => standingCards.get(id) ?? card
  const centres = centresOf({
    card,
    cardHeight,
    comingIds,
    groups: siblingGroupsOf(lineage, [...standingCards.keys()]).filter(
      ({ parentIds }) => parentIds.every((id) => standingCards.has(id))
    ),
    standing
  })
  const edges = others.flatMap((touched) => [
    { touched, x: touched.x - CARD_WIDTH, y: touched.y },
    { touched, x: touched.x + CARD_WIDTH, y: touched.y },
    { touched, x: touched.x, y: touched.y - cardHeight },
    { touched, x: touched.x, y: touched.y + cardHeight }
  ])

  return (point) => {
    const stuck = nearestWithinReach(edges, ({ x, y }) =>
      Math.max(Math.abs(x - point.x), Math.abs(y - point.y))
    )
    if (stuck !== undefined) {
      const { touched, x, y } = stuck
      return {
        guides: {
          across: [edgeGuide({ x, y }, { cardHeight, touched })],
          down: []
        },
        point: { x, y }
      }
    }

    const centre = nearestWithinReach(centres, ({ x }) => Math.abs(x - point.x))
    const column =
      centre === undefined
        ? nearestWithinReach(others, ({ x }) => Math.abs(x - point.x))
        : undefined
    const row = nearestWithinReach(others, ({ y }) => Math.abs(y - point.y))
    const placed = {
      x: centre?.x ?? column?.x ?? point.x,
      y: row?.y ?? point.y
    }
    const placedStanding: Standing = (id) => {
      const { x, y } = standing(id)
      return comingIds.has(id)
        ? { x: x + placed.x - card.x, y: y + placed.y - card.y }
        : { x, y }
    }

    const across = centre?.guidesAt(placedStanding) ?? []
    if (column !== undefined) {
      const { end, start } = lineThrough(
        placed.y,
        others.filter(({ x }) => x === placed.x).map(({ y }) => y)
      )
      across.push({
        from: { x: centreX(placed), y: start - OVERRUN },
        kind: 'axis',
        to: { x: centreX(placed), y: end + cardHeight + OVERRUN }
      })
    }
    const down: SnapGuide[] = []
    if (row !== undefined) {
      const { end, start } = lineThrough(
        placed.x,
        others.filter(({ y }) => y === placed.y).map(({ x }) => x)
      )
      const y = placed.y - CLEARANCE
      down.push({
        from: { x: start - OVERRUN, y },
        kind: 'axis',
        to: { x: end + CARD_WIDTH + OVERRUN, y }
      })
    }
    return { guides: { across, down }, point: placed }
  }
}

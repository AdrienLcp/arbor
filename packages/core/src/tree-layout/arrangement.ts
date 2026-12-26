import type { EntityId } from '@arbor/protocol/entity-id'
import type { EntityOperation, Operation } from '@arbor/protocol/operation'
import type { Person, PersonPlace } from '@arbor/protocol/person'

import type { FamilyState } from '../family/family-state'
import { arrangedConnectors } from './arranged-connectors'
import { COMPACT_CARD_HEIGHT, COMPACT_ROW_HEIGHT } from './compact-layout'
import { type FamilyLineage, familyLineage } from './family-lineage'
import { layoutWholeFamily } from './layout-whole-family'
import { repeatedParents } from './repeated-parents'
import type { TreeCard, TreeLayout, TreePoint } from './tree-layout'
import {
  CARD_HEIGHT,
  CARD_WIDTH,
  ROW_HEIGHT,
  SIBLING_BLOCK_GAP
} from './tree-metrics'

/** The family's tree as arranged by hand, before anyone is moved again: everyone once, where they stand. */
export type Arrangement = {
  lineage: FamilyLineage
  people: readonly TreeCard[]
  /** The people whose place is still the one worked out for them, not one the family recorded. */
  unplacedIds: ReadonlySet<EntityId>
}

/** Places are recorded with a row as tall as the tidy tree's; compact stickers bring the rows as much closer as they do there. */
const COMPACT_SCALE = COMPACT_ROW_HEIGHT / ROW_HEIGHT

/** Heights follow the sticker's own, so two cards that touch without their photos still touch, and never overlap, with them. */
const heightScale = (cardHeight: number) =>
  (COMPACT_SCALE * cardHeight) / COMPACT_CARD_HEIGHT

/** How tall a card stands among the recorded places. */
export const RECORDED_CARD_HEIGHT = COMPACT_CARD_HEIGHT / COMPACT_SCALE

/** How close to another card's row, column or edge a dropped card is pulled to it. */
const ALIGNING_REACH = 10

const distance = (first: TreePoint, second: TreePoint) =>
  Math.hypot(first.x - second.x, first.y - second.y)

const nearestTo = <Card extends TreePoint>(
  from: TreePoint,
  cards: readonly Card[]
): Card | undefined =>
  cards.reduce<Card | undefined>(
    (nearest, card) =>
      nearest === undefined || distance(card, from) < distance(nearest, from)
        ? card
        : nearest,
    undefined
  )

const overlaps = (first: TreePoint, second: TreePoint) =>
  Math.abs(first.x - second.x) < CARD_WIDTH &&
  Math.abs(first.y - second.y) < RECORDED_CARD_HEIGHT

const isInTree = (family: FamilyState, { id }: Person) =>
  !family.binnedPersonIds.has(id)

/** Whether the family ever moved someone of its tree by hand. */
export const isArranged = (family: FamilyState): boolean =>
  family.persons
    .values()
    .some((person) => person.place !== null && isInTree(family, person))

const relativesOf = (
  lineage: FamilyLineage,
  personId: EntityId
): ReadonlySet<EntityId> =>
  new Set([
    ...lineage
      .unionsOf(personId)
      .flatMap(({ partnerIds }) => partnerIds.filter((id) => id !== null)),
    ...lineage.parentLinksOf(personId).map(({ parentId }) => parentId),
    ...lineage.childLinksOf(personId).map(({ childId }) => childId)
  ])

/**
 * Everyone where the family put them. Whoever was added since stands by
 * their closest relative as the tidy tree would have them, slid right until
 * they cover no one; before anyone was moved, everyone keeps their tidy place.
 */
export const arrangementOf = (
  family: FamilyState,
  startingPersonIds: readonly EntityId[] = []
): Arrangement => {
  const lineage = familyLineage(family)
  const tidyCards = layoutWholeFamily(family, startingPersonIds).cards
  const tidyPeople = tidyCards.filter((card) => !card.isRepeated)
  const placeOf = ({ personId }: TreeCard) =>
    family.persons.get(personId)?.place ?? null

  const standing = new Map<EntityId, TreePoint>()
  for (const card of tidyPeople) {
    const place = placeOf(card)
    if (place !== null) standing.set(card.personId, place)
  }
  const waiting = tidyPeople.filter((card) => placeOf(card) === null)
  const unplacedIds = new Set(waiting.map(({ personId }) => personId))

  if (standing.size === 0) {
    for (const { personId, x, y } of waiting) standing.set(personId, { x, y })
    waiting.length = 0
  }
  while (waiting.length > 0) {
    const hasStandingRelative = ({ personId }: TreeCard) =>
      [...relativesOf(lineage, personId)].some((id) => standing.has(id))
    const next = Math.max(waiting.findIndex(hasStandingRelative), 0)
    const [card] = waiting.splice(next, 1)
    if (card === undefined) break

    const relatives = relativesOf(lineage, card.personId)
    const settled = tidyPeople.filter(({ personId }) => standing.has(personId))
    const kin = settled.filter(({ personId }) => relatives.has(personId))
    const beside = nearestTo(card, kin.length > 0 ? kin : settled)
    const from = beside === undefined ? card : standing.get(beside.personId)
    let x = Math.round((from?.x ?? 0) + card.x - (beside?.x ?? card.x))
    const y = Math.round((from?.y ?? 0) + card.y - (beside?.y ?? card.y))
    while (standing.values().some((place) => overlaps(place, { x, y }))) {
      x += CARD_WIDTH + SIBLING_BLOCK_GAP
    }
    standing.set(card.personId, { x, y })
  }

  return {
    lineage,
    people: tidyPeople.map((card) => ({
      ...card,
      ...(standing.get(card.personId) ?? {})
    })),
    unplacedIds
  }
}

/** The place to record for a card dropped at a point of the drawing. */
export const placeAt = (
  { x, y }: TreePoint,
  cardHeight: number
): PersonPlace => ({
  x: Math.round(x),
  y: Math.round(y / heightScale(cardHeight))
})

/** The arranged tree drawn, its lines following whoever `moved` holds elsewhere, parents drawn again over children too far to reach. */
export const layoutArrangement = (
  { lineage, people }: Arrangement,
  {
    isCompact,
    moved = new Map()
  }: { isCompact: boolean; moved?: ReadonlyMap<EntityId, PersonPlace> }
): TreeLayout => {
  const cardHeight = isCompact ? COMPACT_CARD_HEIGHT : CARD_HEIGHT
  const cards = people
    .map((card) => ({ ...card, ...moved.get(card.personId) }))
    .map((card) => ({ ...card, y: card.y * heightScale(cardHeight) }))

  const connectors = arrangedConnectors({ cardHeight, cards, lineage })
  const repeated = repeatedParents({ cardHeight, cards, connectors })

  return repeated.length === 0
    ? { cardHeight, cards, connectors }
    : {
        cardHeight,
        cards: [...cards, ...repeated.flatMap((copy) => copy.cards)],
        connectors: arrangedConnectors({
          cardHeight,
          cards,
          lineage,
          repeated
        })
      }
}

/**
 * The point pulled right against a card it nearly touches, so a couple can be
 * stuck together, else into line with the closest row and column of the other
 * cards, so partners stand level without a steady hand.
 */
export const alignedPoint = (
  point: TreePoint,
  { cardHeight, others }: { cardHeight: number; others: readonly TreePoint[] }
): TreePoint => {
  const isWithinReach = (target: TreePoint) =>
    Math.abs(target.x - point.x) <= ALIGNING_REACH &&
    Math.abs(target.y - point.y) <= ALIGNING_REACH
  const stuck = nearestTo(
    point,
    others
      .flatMap(({ x, y }) => [
        { x: x - CARD_WIDTH, y },
        { x: x + CARD_WIDTH, y },
        { x, y: y - cardHeight },
        { x, y: y + cardHeight }
      ])
      .filter(isWithinReach)
  )
  if (stuck !== undefined) return stuck

  const alignedOn = (axis: 'x' | 'y'): number => {
    const [closest] = others
      .map((other) => other[axis])
      .filter((value) => Math.abs(value - point[axis]) <= ALIGNING_REACH)
      .toSorted(
        (first, second) =>
          Math.abs(first - point[axis]) - Math.abs(second - point[axis])
      )
    return closest ?? point[axis]
  }
  return { x: alignedOn('x'), y: alignedOn('y') }
}

const placeChange = (
  personId: EntityId,
  { after, before }: { after: PersonPlace | null; before: PersonPlace | null }
): EntityOperation => ({
  after: { place: after },
  before: { place: before },
  personId,
  type: 'person.update'
})

const isSamePlace = (first: PersonPlace | null, second: PersonPlace | null) =>
  first?.x === second?.x && first?.y === second?.y

const asOneOperation = (
  operations: readonly EntityOperation[]
): Operation | null =>
  operations.length === 0
    ? null
    : { operations: [...operations], type: 'group' }

/**
 * Records where people were moved, and with them everyone who had no
 * recorded place yet: from then on nobody moves unless someone moves them.
 * `null` when nobody stands anywhere new.
 */
export const arrangingOperation = (
  { people, unplacedIds }: Arrangement,
  {
    moved,
    persons
  }: {
    moved: ReadonlyMap<EntityId, PersonPlace>
    persons: ReadonlyMap<EntityId, Person>
  }
): Operation | null => {
  const changes = [...moved].flatMap(([personId, after]) => {
    const person = persons.get(personId)
    return person === undefined || isSamePlace(person.place, after)
      ? []
      : [placeChange(personId, { after, before: person.place })]
  })
  if (changes.length === 0) return null
  const settling = people
    .filter(({ personId }) => unplacedIds.has(personId) && !moved.has(personId))
    .map(({ personId, x, y }) =>
      placeChange(personId, {
        after: { x: Math.round(x), y: Math.round(y) },
        before: null
      })
    )
  return asOneOperation([...changes, ...settling])
}

/** Forgets every recorded place: the family is back to the tidy tree. */
export const tidyingOperation = (family: FamilyState): Operation | null =>
  asOneOperation(
    [...family.persons.values()].flatMap((person) =>
      person.place === null || !isInTree(family, person)
        ? []
        : [placeChange(person.id, { after: null, before: person.place })]
    )
  )

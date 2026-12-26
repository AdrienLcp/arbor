import type { EntityId } from '@arbor/protocol/entity-id'
import type { PersonPlace } from '@arbor/protocol/person'

import { type Arrangement, RECORDED_CARD_HEIGHT } from './arrangement'
import type { TreePoint } from './tree-layout'
import { CARD_WIDTH, PARTNER_GAP } from './tree-metrics'

/** The least paper left between two people side by side, unless they are stuck together on purpose. */
export const MIN_GAP = 16
/** Places are recorded in whole numbers: cards this close to touching do touch. */
const ROUNDING = 1

type Direction = -1 | 1

const areLevel = (first: TreePoint, second: TreePoint) =>
  Math.abs(first.y - second.y) < RECORDED_CARD_HEIGHT - ROUNDING

/** The paper from one card to the next one in a direction, negative when they overlap. */
const gapToward = (direction: Direction, from: TreePoint, to: TreePoint) =>
  direction * (to.x - from.x) - CARD_WIDTH

/**
 * Where everyone goes when people are put at `places`, one or several moved
 * together: whoever they would cover, or come too close to, slides aside
 * along the row and pushes the next one in turn, past the whole group when
 * its gaps are too narrow to stand in. Partners keep their distance, people
 * stuck together stay so, and nobody else moves.
 */
export const makingRoomFor = (
  { lineage, people }: Arrangement,
  {
    moved = new Map(),
    places
  }: {
    /** People already moved, whose new place the family has not recorded yet. */
    moved?: ReadonlyMap<EntityId, PersonPlace>
    places: ReadonlyMap<EntityId, PersonPlace>
  }
): ReadonlyMap<EntityId, PersonPlace> => {
  const before = new Map(
    people.map((card) => {
      const { x, y } = moved.get(card.personId) ?? card
      return [card.personId, { x, y }]
    })
  )
  const partnersOf = (id: EntityId) =>
    new Set(lineage.unionsOf(id).flatMap(({ partnerIds }) => partnerIds))

  /** The first place from `place` on, in a direction, that no one being put down leaves too little paper around. */
  const clearOfPlaces = (place: TreePoint, direction: Direction): TreePoint => {
    const blocking = [...places.values()].find(
      (put) =>
        areLevel(put, place) &&
        Math.abs(put.x - place.x) < CARD_WIDTH + MIN_GAP - ROUNDING &&
        Math.abs(Math.abs(put.x - place.x) - CARD_WIDTH) > ROUNDING
    )
    return blocking === undefined
      ? place
      : clearOfPlaces(
          { x: blocking.x + direction * (CARD_WIDTH + MIN_GAP), y: place.y },
          direction
        )
  }

  const after = new Map([...before, ...places])
  const pushedToward = new Map<EntityId, Direction>()
  const pushing = [...places.keys()]
  for (let id = pushing.shift(); id !== undefined; id = pushing.shift()) {
    const pusher = after.get(id)
    const pusherBefore = before.get(id)
    if (pusher === undefined || pusherBefore === undefined) continue
    const isPut = places.has(id)
    const partners = partnersOf(id)

    for (const [otherId, other] of after) {
      if (places.has(otherId) || otherId === id || !areLevel(pusher, other))
        continue
      const direction = pushedToward.get(id) ?? (other.x < pusher.x ? -1 : 1)
      if (pushedToward.get(otherId) === -direction) continue

      const gap = gapToward(direction, pusher, other)
      const gapBefore = gapToward(direction, pusherBefore, other)
      if (!isPut && gapBefore < -ROUNDING) continue
      const kept = isPut
        ? Math.abs(gap) <= ROUNDING
          ? 0
          : MIN_GAP
        : Math.min(gapBefore, partners.has(otherId) ? PARTNER_GAP : MIN_GAP)
      if (gap >= kept - ROUNDING) continue

      after.set(
        otherId,
        clearOfPlaces(
          { x: pusher.x + direction * (CARD_WIDTH + kept), y: other.y },
          direction
        )
      )
      pushedToward.set(otherId, direction)
      pushing.push(otherId)
    }
  }
  return new Map(
    [...after]
      .filter(([id]) => places.has(id) || pushedToward.has(id))
      .map(([id, { x, y }]) => [id, { x: Math.round(x), y: Math.round(y) }])
  )
}

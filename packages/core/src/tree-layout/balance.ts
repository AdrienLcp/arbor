import type { EntityId } from '@arbor/protocol/entity-id'
import type { PersonPlace } from '@arbor/protocol/person'

import { type Arrangement, RECORDED_CARD_HEIGHT } from './arrangement'
import type { FamilyLineage } from './family-lineage'
import type { TreePoint } from './tree-layout'
import { CARD_WIDTH, PARTNER_GAP, SIBLING_BLOCK_GAP } from './tree-metrics'

/** Places are recorded in whole numbers: cards this close to touching do touch. */
const ROUNDING = 1
/** People nearly level stand on one row; further off, they were put there on purpose. */
const ROW_REACH = 0.7 * RECORDED_CARD_HEIGHT
/** Relatives further aside than this are drawn apart on purpose: balancing never drags two branches together. */
const FAMILY_REACH = 5 * CARD_WIDTH
/** Partners further apart than this have someone or something between them. */
const PARTNER_REACH = 4 * CARD_WIDTH
/** A child this close to standing under the middle of their parents is put right there: a line with a small kink reads as a mistake. */
const KINK = 32
/** Rounds of everyone leaning toward their relatives, enough for a large family to settle. */
const ROUNDS = 240
/** Balancing again a balanced tree moves people by less than this: nobody would see it. */
const LEAST_MOVE = 3

/** How strongly each wish pulls. Staying where one was put is the weakest, but it is what keeps the tree the family's own. */
const PULL = {
  betweenSiblings: 0.5,
  nearlyOver: 8,
  partner: 4,
  relatives: 1,
  stay: 0.2
} as const
/** The share of its wish a block follows each round: two that lean toward each other would swap places at full pace. */
const PACE = 0.5

/** People stuck edge to edge, who move as one. */
type Block = { ids: readonly EntityId[] }

type Wishes = (block: Block | undefined, by: number, pull: number) => void

const overlapsAlong = (axis: 'x' | 'y', first: TreePoint, second: TreePoint) =>
  Math.abs(first[axis] - second[axis]) <
  (axis === 'x' ? CARD_WIDTH : RECORDED_CARD_HEIGHT) - ROUNDING

const areTouching = (first: TreePoint, second: TreePoint) => {
  const aside = Math.abs(first.x - second.x) - CARD_WIDTH
  const below = Math.abs(first.y - second.y) - RECORDED_CARD_HEIGHT
  return (
    (Math.abs(aside) <= ROUNDING && below < -ROUNDING) ||
    (Math.abs(below) <= ROUNDING && aside < -ROUNDING)
  )
}

const middleOf = (values: readonly number[]) =>
  (Math.min(...values) + Math.max(...values)) / 2

const blocksOf = (
  places: ReadonlyMap<EntityId, PersonPlace>
): ReadonlyMap<EntityId, Block> => {
  const blockOf = new Map<EntityId, Block>()
  for (const [id, place] of places) {
    if (blockOf.has(id)) continue
    const ids = [id]
    // Whoever is found touching joins the list being walked, and brings those touching them.
    for (const memberId of ids) {
      const member = places.get(memberId) ?? place
      for (const [otherId, other] of places)
        if (!ids.includes(otherId) && areTouching(member, other))
          ids.push(otherId)
    }
    const block = { ids }
    for (const memberId of ids) blockOf.set(memberId, block)
  }
  return blockOf
}

/** The heights people stand at, the most crowded first, each row claiming whoever is nearly level with it. */
const rowsOf = (heights: readonly number[]): readonly number[] => {
  const rows: number[] = []
  let left = heights.toSorted((first, second) => first - second)
  while (left.length > 0) {
    const crowd = left
      .map((row) =>
        left.filter((height) => Math.abs(height - row) <= ROW_REACH)
      )
      .reduce((largest, other) =>
        other.length > largest.length ? other : largest
      )
    // The height most of them share, so a row the family kept straight stays where it is; else the middle one.
    const [shared = []] = [
      ...Map.groupBy(crowd, (height) => height).values()
    ].toSorted((first, second) => second.length - first.length)
    const row =
      shared.length > 1 ? shared[0] : crowd[Math.floor(crowd.length / 2)]
    if (row === undefined) break
    rows.push(row)
    left = left.filter((height) => Math.abs(height - row) > ROW_REACH)
  }
  return rows
}

/** Puts whoever is nearly level with a row on it, unless that would cover someone. */
const levelled = (
  places: ReadonlyMap<EntityId, PersonPlace>,
  blocks: ReadonlySet<Block>
): Map<EntityId, PersonPlace> => {
  const after = new Map(places)
  const rows = rowsOf([...places.values()].map(({ y }) => y))
  // Twice: the first ones to fall into line leave the others room to.
  for (const { ids } of [...blocks, ...blocks]) {
    const members = ids.flatMap((id) => after.get(id) ?? [])
    const top = Math.min(...members.map(({ y }) => y))
    const row = rows.find((height) => Math.abs(height - top) <= ROW_REACH)
    if (row === undefined || row === top) continue
    const isCovering = members.some((member) => {
      const moved = { x: member.x, y: member.y + row - top }
      return [...after].some(
        ([id, other]) =>
          !ids.includes(id) &&
          overlapsAlong('x', member, other) &&
          overlapsAlong('y', moved, other) &&
          !overlapsAlong('y', member, other)
      )
    })
    if (isCovering) continue
    for (const id of ids) {
      const place = after.get(id)
      if (place !== undefined)
        after.set(id, { x: place.x, y: place.y + row - top })
    }
  }
  return after
}

const arePartners = (
  lineage: FamilyLineage,
  first: EntityId,
  other: EntityId
) =>
  lineage.unionsOf(first).some(({ partnerIds }) => partnerIds.includes(other))

type Neighbours = { apart: number; left: EntityId; right: EntityId }

/** Who must stay to the right of whom, and how far: only the next ones along, who keep everyone behind them in order too. */
const neighboursOf = (
  lineage: FamilyLineage,
  places: ReadonlyMap<EntityId, PersonPlace>,
  blockOf: ReadonlyMap<EntityId, Block>
): readonly Neighbours[] => {
  const inOrder = [...places].toSorted(
    ([, first], [, second]) => first.x - second.x
  )
  return inOrder.flatMap(([left, from], index) => {
    const next: PersonPlace[] = []
    return inOrder.slice(index + 1).flatMap(([right, to]) => {
      if (
        blockOf.get(left) === blockOf.get(right) ||
        !overlapsAlong('y', from, to) ||
        next.some((between) => between.y === to.y)
      )
        return []
      next.push(to)
      const gap = arePartners(lineage, left, right)
        ? PARTNER_GAP
        : SIBLING_BLOCK_GAP
      return [{ apart: CARD_WIDTH + gap, left, right }]
    })
  })
}

/** The brothers and sisters of each couple, or lone parent. */
const familiesOf = (lineage: FamilyLineage, ids: readonly EntityId[]) =>
  [
    ...Map.groupBy(ids, (id) =>
      [...new Set(lineage.parentLinksOf(id).map(({ parentId }) => parentId))]
        .toSorted()
        .join(' ')
    )
  ]
    .filter(([parents]) => parents !== '')
    .map(([, childIds]) => ({
      childIds,
      parentIds: [
        ...new Set(
          childIds.flatMap((id) =>
            lineage.parentLinksOf(id).map(({ parentId }) => parentId)
          )
        )
      ]
    }))

/**
 * Half way between the free tree and the tidy one: everyone keeps their side,
 * their order and their row, while people nearly level fall into line,
 * partners stand a union's words apart, parents come over the middle of their
 * children, and the gaps between brothers and sisters even out. People stuck
 * together stay so. Holds only those who move.
 */
export const balancedPlaces = (
  { lineage, people }: Arrangement,
  moved: ReadonlyMap<EntityId, PersonPlace> = new Map()
): ReadonlyMap<EntityId, PersonPlace> => {
  const before = new Map(
    people.map((card): [EntityId, PersonPlace] => {
      const { x, y } = moved.get(card.personId) ?? card
      return [card.personId, { x, y }]
    })
  )
  const blockOf = blocksOf(before)
  const blocks = new Set(blockOf.values())
  const places = levelled(before, blocks)
  const neighbours = neighboursOf(lineage, places, blockOf)
  const standingOf = (id: EntityId) => (places.get(id)?.x ?? 0) + CARD_WIDTH / 2
  const families = familiesOf(lineage, [...places.keys()]).flatMap(
    ({ childIds, parentIds }) => {
      const over = middleOf(parentIds.map(standingOf))
      const near = childIds.filter(
        (id) => Math.abs(standingOf(id) - over) <= FAMILY_REACH
      )
      return near.length === 0 ? [] : [{ childIds: near, parentIds }]
    }
  )
  const couples = [
    ...new Set([...places.keys()].flatMap((id) => lineage.unionsOf(id)))
  ].flatMap(({ partnerIds: [first, second] }) => {
    const from = places.get(first)
    const to = second === null ? undefined : places.get(second)
    return second === null ||
      from === undefined ||
      to === undefined ||
      !overlapsAlong('y', from, to) ||
      Math.abs(to.x - from.x) > PARTNER_REACH
      ? []
      : [{ first, second, side: Math.sign(to.x - from.x) || 1 }]
  })

  /** How far each block has slid from where it stood. */
  const slid = new Map([...blocks].map((block) => [block, 0]))
  const slidOf = (block: Block | undefined) =>
    block === undefined ? 0 : (slid.get(block) ?? 0)
  const centreOf = (id: EntityId) => standingOf(id) + slidOf(blockOf.get(id))

  const wishOfPartners = (wish: Wishes) => {
    for (const { first, second, side } of couples) {
      const apart = centreOf(second) - centreOf(first)
      const by = (apart - side * (CARD_WIDTH + PARTNER_GAP)) / 2
      wish(blockOf.get(first), by, PULL.partner)
      wish(blockOf.get(second), -by, PULL.partner)
    }
  }
  const wishOfFamilies = (wish: Wishes) => {
    for (const { childIds, parentIds } of families) {
      const by =
        middleOf(parentIds.map(centreOf)) - middleOf(childIds.map(centreOf))
      const pull = Math.abs(by) < KINK ? PULL.nearlyOver : PULL.relatives
      // Both sides pull as hard, however many they are, or the whole family would slide away.
      for (const id of childIds)
        wish(blockOf.get(id), by, pull / childIds.length)
      for (const id of parentIds)
        wish(blockOf.get(id), -by, pull / parentIds.length)

      const inOrder = childIds.toSorted(
        (first, second) => centreOf(first) - centreOf(second)
      )
      for (const [index, id] of inOrder.entries()) {
        const left = inOrder[index - 1]
        const right = inOrder[index + 1]
        if (left === undefined || right === undefined) continue
        const toMiddle = (centreOf(left) + centreOf(right)) / 2 - centreOf(id)
        wish(blockOf.get(id), toMiddle, PULL.betweenSiblings)
        wish(blockOf.get(left), -toMiddle, PULL.betweenSiblings / 2)
        wish(blockOf.get(right), -toMiddle, PULL.betweenSiblings / 2)
      }
    }
  }
  /** Parts whoever came too close, the one on the right giving way by its share. */
  const part = (shareOf: (left: Block, right: Block) => number) => {
    for (const { apart, left, right } of neighbours) {
      const missing = apart - (centreOf(right) - centreOf(left))
      if (missing <= 0) continue
      const leftBlock = blockOf.get(left)
      const rightBlock = blockOf.get(right)
      if (leftBlock === undefined || rightBlock === undefined) continue
      const share = shareOf(leftBlock, rightBlock)
      slid.set(leftBlock, slidOf(leftBlock) - missing * (1 - share))
      slid.set(rightBlock, slidOf(rightBlock) + missing * share)
    }
  }

  for (let round = 0; round < ROUNDS; round++) {
    const wishes = new Map(
      [...blocks].map((block) => [
        block,
        { pull: PULL.stay, sum: -slidOf(block) * PULL.stay }
      ])
    )
    const wish: Wishes = (block, by, pull) => {
      const wished = block === undefined ? undefined : wishes.get(block)
      if (wished === undefined) return
      wished.pull += pull
      wished.sum += by * pull
    }
    wishOfPartners(wish)
    wishOfFamilies(wish)
    for (const [block, { pull, sum }] of wishes)
      slid.set(block, slidOf(block) + (PACE * sum) / pull)
    // Whoever is held the hardest gives way the least.
    part((left, right) => {
      const holdingLeft = wishes.get(left)?.pull ?? 1
      const holdingRight = wishes.get(right)?.pull ?? 1
      return holdingLeft / (holdingLeft + holdingRight)
    })
  }
  // Nobody may be left covered: from the left, each one steps clear for good.
  for (let pass = 0; pass < blocks.size; pass++) {
    const settled = new Map(slid)
    part(() => 1)
    if (blocks.values().every((block) => slidOf(block) === settled.get(block)))
      break
  }

  // Leaning on one another, they may all have drifted one way: as many stand left of where they were as right.
  const slides = [...slid.values()].toSorted((first, second) => first - second)
  const drift = slides[Math.floor(slides.length / 2)] ?? 0

  return new Map(
    [...places].flatMap(([id, { y }]): [EntityId, PersonPlace][] => {
      const was = before.get(id)
      const x = Math.round(centreOf(id) - CARD_WIDTH / 2 - drift)
      const place = { x, y: Math.round(y) }
      return was === undefined ||
        Math.hypot(place.x - was.x, place.y - was.y) < LEAST_MOVE
        ? []
        : [[id, place]]
    })
  )
}

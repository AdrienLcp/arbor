import { describe, expect, it } from 'vitest'

import type { EntityId } from '@arbor/protocol/entity-id'

import { cardSnap } from './card-snap'
import { COMPACT_CARD_HEIGHT } from './compact-layout'
import type { FamilyLineage } from './family-lineage'
import type { TreeCard, TreePoint } from './tree-layout'
import { CARD_WIDTH } from './tree-metrics'

const CHILDREN = 182

const cardAt = (personId: EntityId, { x, y }: TreePoint): TreeCard => ({
  generation: 1,
  isRepeated: false,
  key: personId,
  personId,
  x,
  y
})

const lineageOf = (
  parentsOf: Readonly<Record<EntityId, readonly EntityId[]>>
): FamilyLineage => ({
  childLinksOf: () => [],
  generationOf: () => 1,
  parentLinksOf: (childId) =>
    (parentsOf[childId] ?? []).map((parentId) => ({
      childId,
      id: `${parentId}-${childId}`,
      kind: 'birth',
      parentId
    })),
  personIds: [],
  unionsOf: () => []
})

const snapping = (
  places: Readonly<Record<EntityId, TreePoint>>,
  {
    coming,
    held,
    parentsOf = {}
  }: {
    coming?: readonly EntityId[]
    held: EntityId
    parentsOf?: Readonly<Record<EntityId, readonly EntityId[]>>
  }
) => {
  const cards = Object.entries(places).map(([id, place]) => cardAt(id, place))
  const card = cards.find(({ personId }) => personId === held)
  if (card === undefined) throw new Error(`${held} is not drawn`)
  return cardSnap({
    card,
    cardHeight: COMPACT_CARD_HEIGHT,
    cards,
    comingIds: new Set(coming ?? [held]),
    lineage: lineageOf(parentsOf)
  })
}

/** Two parents 208 apart, three children whose outer ones stand 500 apart. */
const FAMILY = {
  eldest: { x: 0, y: CHILDREN },
  father: { x: 100, y: 0 },
  middle: { x: 300, y: CHILDREN + 60 },
  mother: { x: 308, y: 0 },
  youngest: { x: 500, y: CHILDREN }
}
const PARENTS = ['father', 'mother']
const PARENTS_OF = { eldest: PARENTS, middle: PARENTS, youngest: PARENTS }

describe('[card-snap] lining up', () => {
  const others = { far: { x: 0, y: 100 }, near: { x: 300, y: 106 } }

  it('[card-snap] lines up with a card nearly level, not with one further off', () => {
    const snap = snapping(
      { ...others, held: { x: 150, y: 400 } },
      { held: 'held' }
    )

    const level = snap({ x: 150, y: 104 })
    expect(level.point).toEqual({ x: 150, y: 106 })
    expect(level.guides.down).toHaveLength(1)
    expect(level.guides.across).toEqual([])

    const free = snap({ x: 150, y: 130 })
    expect(free.point).toEqual({ x: 150, y: 130 })
    expect(free.guides).toEqual({ across: [], down: [] })
  })

  it('[card-snap] sticks a card against the edge of the one it nearly touches', () => {
    // The second is a closer column, further down: the card touched wins.
    const snap = snapping(
      {
        column: { x: 4, y: 900 },
        held: { x: 700, y: 700 },
        touched: { x: 0, y: 0 }
      },
      { held: 'held' }
    )

    expect(snap({ x: CARD_WIDTH + 7, y: 4 }).point).toEqual({
      x: CARD_WIDTH,
      y: 0
    })
    const under = snap({ x: 3, y: COMPACT_CARD_HEIGHT - 6 })
    expect(under.point).toEqual({ x: 0, y: COMPACT_CARD_HEIGHT })
    expect(under.guides.across.map(({ kind }) => kind)).toEqual(['edge'])
  })
})

describe('[card-snap] centring among the family', () => {
  it('[card-snap] pulls a couple held together over the middle of their children', () => {
    const snap = snapping(FAMILY, {
      coming: PARENTS,
      held: 'father',
      parentsOf: PARENTS_OF
    })

    const { guides, point } = snap({ x: 153, y: -40 })

    expect(point).toEqual({ x: 146, y: -40 })
    expect(guides.across.map(({ kind }) => kind)).toEqual([
      'axis',
      'distance',
      'distance'
    ])
    const [, left, right] = guides.across.map(({ from, to }) => to.x - from.x)
    expect(left).toBe(right)
  })

  it('[card-snap] mirrors a parent held alone across the middle of the children', () => {
    const snap = snapping(
      { ...FAMILY, mother: { x: 350, y: 0 } },
      { held: 'father', parentsOf: PARENTS_OF }
    )

    expect(snap({ x: 143, y: -40 }).point.x).toBe(150)
  })

  it('[card-snap] pulls an only child under the middle of the parents', () => {
    const { eldest, father, mother } = FAMILY
    const snap = snapping(
      { eldest, father, mother },
      { held: 'eldest', parentsOf: { eldest: PARENTS } }
    )

    expect(snap({ x: 211, y: 300 }).point).toEqual({ x: 204, y: 300 })
    expect(snap({ x: 215, y: 300 }).point).toEqual({ x: 215, y: 300 })
  })

  it('[card-snap] pulls a child half way between two brothers and sisters, and level with them', () => {
    const snap = snapping(FAMILY, { held: 'middle', parentsOf: PARENTS_OF })

    const { guides, point } = snap({ x: 257, y: CHILDREN + 6 })

    expect(point).toEqual({ x: 250, y: CHILDREN })
    expect(guides.across.map(({ from, to }) => to.x - from.x)).toEqual([
      250, 250
    ])
    expect(guides.down).toHaveLength(1)
  })

  it('[card-snap] offers no place between two brothers and sisters too close to stand between', () => {
    const snap = snapping(
      { ...FAMILY, youngest: { x: 200, y: CHILDREN } },
      { held: 'middle', parentsOf: PARENTS_OF }
    )

    expect(snap({ x: 114, y: 600 }).guides.across).toEqual([])
  })

  it('[card-snap] leaves alone a parent and child held together', () => {
    const snap = snapping(FAMILY, {
      coming: ['father', 'middle'],
      held: 'father',
      parentsOf: PARENTS_OF
    })

    expect(snap({ x: 153, y: -40 }).point).toEqual({ x: 153, y: -40 })
  })
})

import { describe, expect, it } from 'vitest'

import type { EntityId } from '@arbor/protocol/entity-id'
import type { Operation } from '@arbor/protocol/operation'
import { operationSchema } from '@arbor/protocol/operation'
import type { PersonPlace } from '@arbor/protocol/person'

import { applyOperation } from '../family/apply-operation'
import { DEMO_FAMILY_OPERATIONS } from '../family/demo-family'
import type { FamilyState } from '../family/family-state'
import { invertOperation } from '../family/invert-operation'
import { replayOperations } from '../family/replay-operations'
import {
  alignedPoint,
  arrangementOf,
  arrangingOperation,
  isArranged,
  layoutArrangement,
  placeAt,
  tidyingOperation
} from './arrangement'
import { COMPACT_CARD_HEIGHT } from './compact-layout'
import { generatedFamily } from './generated-family'
import type { TreeLayout } from './tree-layout'
import { CARD_WIDTH } from './tree-metrics'

const demoFamily = (): FamilyState => {
  const family = replayOperations(DEMO_FAMILY_OPERATIONS)
  if (family.status === 'failure') throw new Error('The demo family is refused')
  return family.data
}

const applied = (family: FamilyState, operation: Operation | null) => {
  if (operation === null) throw new Error('Nothing to apply')
  const next = applyOperation(family, operationSchema.parse(operation))
  if (next.status === 'failure') throw new Error(next.error)
  return next.data
}

const movedTo = (family: FamilyState, personId: EntityId, place: PersonPlace) =>
  applied(
    family,
    arrangingOperation(arrangementOf(family), {
      moved: new Map([[personId, place]]),
      persons: family.persons
    })
  )

/** Where everyone stands, as the family records it. */
const placesIn = ({ cardHeight, cards }: TreeLayout) =>
  new Map(cards.map((card) => [card.personId, placeAt(card, cardHeight)]))

const drawn = (family: FamilyState) =>
  layoutArrangement(arrangementOf(family), { isCompact: false })

const FAR: PersonPlace = { x: 2000, y: -500 }

describe('[arrangement] moving people', () => {
  it('[arrangement] leaves everyone else where they stood', () => {
    const family = demoFamily()
    const before = placesIn(drawn(family))

    const after = placesIn(drawn(movedTo(family, 'anne-morel', FAR)))

    expect(after.get('anne-morel')).toEqual(FAR)
    for (const [personId, place] of before) {
      if (personId !== 'anne-morel') {
        expect(after.get(personId)).toEqual(place)
      }
    }
  })

  it('[arrangement] is undone whole, back to a tree nobody arranged', () => {
    const family = demoFamily()
    const operation = arrangingOperation(arrangementOf(family), {
      moved: new Map([['anne-morel', FAR]]),
      persons: family.persons
    })
    const arranged = applied(family, operation)
    if (operation === null) throw new Error('Nothing to undo')

    expect(isArranged(arranged)).toBe(true)
    expect(applied(arranged, invertOperation(operation))).toEqual(family)
    expect(applied(arranged, tidyingOperation(arranged))).toEqual(family)
  })

  it('[arrangement] records nothing for someone put back where they were', () => {
    const family = movedTo(demoFamily(), 'anne-morel', FAR)

    expect(
      arrangingOperation(arrangementOf(family), {
        moved: new Map([['anne-morel', FAR]]),
        persons: family.persons
      })
    ).toBeNull()
  })

  it('[arrangement] stands someone added later by their family, over nobody', () => {
    const family = movedTo(demoFamily(), 'anne-morel', FAR)
    const anne = family.persons.get('anne-morel')
    if (anne === undefined) throw new Error('Anne is missing')
    const withChild = applied(family, {
      operations: [
        {
          person: { ...anne, givenNames: 'Zoé', id: 'zoe', place: null },
          type: 'person.create'
        },
        {
          filiation: {
            childId: 'zoe',
            id: 'anne-zoe',
            kind: 'birth',
            parentId: 'anne-morel'
          },
          type: 'filiation.create'
        }
      ],
      type: 'group'
    })

    const { cardHeight, cards } = drawn(withChild)
    const zoe = cards.find(({ key }) => key === 'zoe')
    if (zoe === undefined) throw new Error('Zoé is not drawn')

    expect(zoe.y).toBeGreaterThan(FAR.y)
    expect(
      cards.filter(
        (card) =>
          card.key !== 'zoe' &&
          Math.abs(card.x - zoe.x) < CARD_WIDTH &&
          Math.abs(card.y - zoe.y) < cardHeight
      )
    ).toEqual([])
  })
})

describe('[arrangement] the lines', () => {
  it('[arrangement] draws every union and every filiation once, and everyone once', () => {
    for (const family of [demoFamily(), generatedFamily(120)]) {
      const { lineage } = arrangementOf(family)
      const { cards, connectors } = drawn(family)
      const unions = connectors.flatMap((connector) =>
        connector.kind === 'union' && connector.union !== null
          ? connector.union.id
          : []
      )
      const filiations = new Set(
        connectors.flatMap((connector) =>
          connector.kind === 'descent'
            ? connector.filiations.map(({ id }) => id)
            : []
        )
      )
      const people = cards.map(({ personId }) => personId)

      expect(people.toSorted()).toEqual([...lineage.personIds].toSorted())
      expect(unions).toHaveLength(new Set(unions).size)
      expect(new Set(unions)).toEqual(
        new Set(
          lineage.personIds.flatMap((id) =>
            lineage
              .unionsOf(id)
              .filter(({ partnerIds }) => !partnerIds.includes(null))
              .map((union) => union.id)
          )
        )
      )
      expect(filiations).toEqual(
        new Set(
          lineage.personIds.flatMap((id) =>
            lineage.childLinksOf(id).map((filiation) => filiation.id)
          )
        )
      )
    }
  })

  it('[arrangement] ties parents drawn again over a far child once each time', () => {
    const family = generatedFamily(120)
    const arrangement = arrangementOf(family)
    const start = placesIn(drawn(family))
    const repeatedTies = [...start].flatMap(([personId, { x, y }]) => {
      const { cards, connectors } = layoutArrangement(arrangement, {
        isCompact: false,
        moved: new Map([[personId, { x: x + 20_000, y }]])
      })
      const ties = connectors.flatMap((connector) =>
        connector.kind === 'union' && connector.isRepeated
          ? JSON.stringify(connector.points)
          : []
      )
      expect(new Set(ties).size).toBe(ties.length)
      expect(new Set(cards.map(({ key }) => key)).size).toBe(cards.length)
      return ties
    })

    expect(repeatedTies.length).toBeGreaterThan(0)
  })

  it('[arrangement] end at the card of whoever was moved, wherever they stand', () => {
    const family = demoFamily()
    const start = placesIn(drawn(family)).get('lucie-morel')
    if (start === undefined) throw new Error('Lucie is not drawn')
    const steps = [-900, -300, -100, 0, 100, 300, 900]

    for (const dx of steps) {
      for (const dy of steps) {
        const place = { x: start.x + dx, y: start.y + dy }
        const { cardHeight, cards, connectors } = layoutArrangement(
          arrangementOf(family),
          { isCompact: false, moved: new Map([['lucie-morel', place]]) }
        )
        const top = cards.find(({ key }) => key === 'lucie-morel')?.y ?? 0
        const descents = connectors.filter(
          (connector) =>
            connector.kind === 'descent' && connector.childId === 'lucie-morel'
        )
        expect(descents.length).toBeGreaterThan(0)
        for (const { points } of descents) {
          const end = points.at(-1)
          expect(end?.x).toBeGreaterThanOrEqual(place.x)
          expect(end?.x).toBeLessThanOrEqual(place.x + CARD_WIDTH)
          expect(end?.y).toBeGreaterThanOrEqual(top)
          expect(end?.y).toBeLessThanOrEqual(top + cardHeight)
        }
      }
    }
  })
})

describe('[arrangement] a child nearly under the middle of their parents', () => {
  /** Where an only child's line starts and ends, and where their parents' comes down, the child standing `aside` from under it. */
  const linesOverChildAside = (aside: number) => {
    const family = generatedFamily(120)
    const arrangement = arrangementOf(family)
    const { lineage, people } = arrangement
    const onlyChild = people.find(({ personId }) => {
      const parentIds = lineage
        .parentLinksOf(personId)
        .map(({ parentId }) => parentId)
      return (
        parentIds.length === 2 &&
        parentIds.every((id) => lineage.childLinksOf(id).length === 1)
      )
    })
    if (onlyChild === undefined) throw new Error('Nobody is an only child')
    const parentXs = lineage
      .parentLinksOf(onlyChild.personId)
      .flatMap(
        ({ parentId }) =>
          people.find(({ personId }) => personId === parentId)?.x ?? []
      )
    const parentsX = (Math.min(...parentXs) + Math.max(...parentXs)) / 2
    const { connectors } = layoutArrangement(arrangement, {
      isCompact: false,
      moved: new Map([
        [onlyChild.personId, { x: parentsX + aside, y: onlyChild.y }]
      ])
    })
    const descent = connectors.find(
      (connector) =>
        connector.kind === 'descent' && connector.childId === onlyChild.personId
    )
    return {
      childXs: descent?.points.map(({ x }) => x),
      stemX: parentsX + CARD_WIDTH / 2
    }
  }

  it('[arrangement] hangs from one straight line, on either side', () => {
    for (const aside of [-20, -1, 0, 1, 20]) {
      const { childXs, stemX } = linesOverChildAside(aside)
      expect(childXs).toEqual([stemX, stemX])
    }
  })

  it('[arrangement] keeps their bar once they stand clearly aside', () => {
    const { childXs, stemX } = linesOverChildAside(60)
    expect(childXs).toEqual([stemX + 60, stemX + 60])
  })
})

describe('[arrangement] dropping a card', () => {
  it('[arrangement] records the same place from compact stickers', () => {
    const family = movedTo(demoFamily(), 'anne-morel', FAR)
    const compact = layoutArrangement(arrangementOf(family), {
      isCompact: true
    })
    const anne = compact.cards.find(({ key }) => key === 'anne-morel')
    if (anne === undefined) throw new Error('Anne is not drawn')

    expect(placeAt(anne, COMPACT_CARD_HEIGHT)).toEqual(FAR)
  })

  it('[arrangement] lines up with a card nearly level, not with one further off', () => {
    const others = [
      { x: 0, y: 100 },
      { x: 300, y: 106 }
    ]
    const near = { cardHeight: COMPACT_CARD_HEIGHT, others }
    expect(alignedPoint({ x: 150, y: 104 }, near)).toEqual({ x: 150, y: 106 })
    expect(alignedPoint({ x: 150, y: 130 }, near)).toEqual({ x: 150, y: 130 })
  })

  it('[arrangement] sticks a card against the edge of the one it nearly touches', () => {
    const near = {
      cardHeight: COMPACT_CARD_HEIGHT,
      // The second is a closer column, further down: the card touched wins.
      others: [
        { x: 0, y: 0 },
        { x: 4, y: 900 }
      ]
    }

    expect(alignedPoint({ x: CARD_WIDTH + 7, y: 4 }, near)).toEqual({
      x: CARD_WIDTH,
      y: 0
    })
    expect(alignedPoint({ x: 3, y: COMPACT_CARD_HEIGHT - 6 }, near)).toEqual({
      x: 0,
      y: COMPACT_CARD_HEIGHT
    })
  })

  it('[arrangement] keeps a couple stuck one above the other without their photos stuck with them', () => {
    const family = demoFamily()
    const louis = layoutArrangement(arrangementOf(family), {
      isCompact: true
    }).cards.find(({ key }) => key === 'louis-morel')
    if (louis === undefined) throw new Error('Louis is not drawn')
    const stuck = movedTo(
      family,
      'helene-roux',
      placeAt(
        { x: louis.x, y: louis.y + COMPACT_CARD_HEIGHT },
        COMPACT_CARD_HEIGHT
      )
    )

    const { cardHeight, cards } = drawn(stuck)
    const topOf = (id: EntityId) => cards.find(({ key }) => key === id)?.y ?? 0

    expect(
      Math.abs(topOf('helene-roux') - topOf('louis-morel') - cardHeight)
    ).toBeLessThan(1)
  })
})

import { describe, expect, it } from 'vitest'

import type { EntityId } from '@arbor/protocol/entity-id'
import type { PersonPlace } from '@arbor/protocol/person'

import { DEMO_FAMILY_OPERATIONS } from '../family/demo-family'
import { replayOperations } from '../family/replay-operations'
import {
  type Arrangement,
  arrangementOf,
  RECORDED_CARD_HEIGHT
} from './arrangement'
import { balancedPlaces } from './balance'
import { generatedFamily } from './generated-family'
import { CARD_WIDTH } from './tree-metrics'

const demoArrangement = (): Arrangement => {
  const family = replayOperations(DEMO_FAMILY_OPERATIONS)
  if (family.status === 'failure') throw new Error('The demo family is refused')
  return arrangementOf(family.data)
}

/** Everyone knocked off their place by up to `reach`, the same way at each run. */
const shaken = (arrangement: Arrangement, reach: number): Arrangement => ({
  ...arrangement,
  people: arrangement.people.map((card, index) => ({
    ...card,
    x: Math.round(card.x + reach * Math.sin(index * 7)),
    y: Math.round(card.y + (reach / 2) * Math.cos(index * 5))
  }))
})

const withPlaces = (
  arrangement: Arrangement,
  places: ReadonlyMap<EntityId, PersonPlace>
): Arrangement => ({
  ...arrangement,
  people: arrangement.people.map((card) => ({
    ...card,
    ...places.get(card.personId)
  }))
})

const balanced = (arrangement: Arrangement) =>
  withPlaces(arrangement, balancedPlaces(arrangement))

const standing = ({ people }: Arrangement, personId: EntityId) => {
  const card = people.find((person) => person.personId === personId)
  if (card === undefined) throw new Error(`${personId} is not on the tree`)
  return card
}

const middleOf = (arrangement: Arrangement, ids: readonly EntityId[]) => {
  const xs = ids.map((id) => standing(arrangement, id).x)
  return (Math.min(...xs) + Math.max(...xs)) / 2
}

const coveredPairs = ({ people }: Arrangement) =>
  people.flatMap((card, index) =>
    people
      .slice(index + 1)
      .filter(
        (other) =>
          Math.abs(card.x - other.x) < CARD_WIDTH - 1 &&
          Math.abs(card.y - other.y) < RECORDED_CARD_HEIGHT - 1
      )
      .map((other) => `${card.personId} / ${other.personId}`)
  )

describe('[arrangement] balancing a tree arranged by hand', () => {
  it('[arrangement] puts partners nearly level in line, and their child under the middle of them', () => {
    const after = balanced(shaken(demoArrangement(), 40))

    expect(standing(after, 'marie-le-goff').y).toBe(
      standing(after, 'auguste-morel').y
    )
    expect(
      Math.abs(
        middleOf(after, ['marie-le-goff', 'auguste-morel']) -
          middleOf(after, ['louis-morel', 'jeanne-morel'])
      )
    ).toBeLessThan(CARD_WIDTH / 4)
  })

  it('[arrangement] leaves nobody covered, however messy or large the tree', () => {
    for (const arrangement of [
      demoArrangement(),
      arrangementOf(generatedFamily(200))
    ])
      expect(coveredPairs(balanced(shaken(arrangement, 120)))).toEqual([])
  })

  it('[arrangement] keeps people stuck together so, and someone put on a height of their own there', () => {
    const arrangement = demoArrangement()
    const louis = standing(arrangement, 'louis-morel')
    const jeanne = standing(arrangement, 'jeanne-morel')
    const arranged = withPlaces(
      arrangement,
      new Map([
        ['helene-roux', { x: louis.x - CARD_WIDTH, y: louis.y }],
        ['jeanne-morel', { x: jeanne.x, y: jeanne.y - 130 }]
      ])
    )

    const after = balanced(arranged)

    expect(
      standing(after, 'louis-morel').x - standing(after, 'helene-roux').x
    ).toBe(CARD_WIDTH)
    expect(standing(after, 'jeanne-morel').y).toBe(jeanne.y - 130)
  })

  it('[arrangement] starts from where people were just dropped, and moves them far less the second time', () => {
    const arrangement = demoArrangement()
    const moved = new Map([['simone-morel', { x: 5000, y: 700 }]])
    expect(
      balancedPlaces(arrangement, moved).get('simone-morel')?.x ?? 5000
    ).toBeGreaterThan(4000)

    const travelled = (from: Arrangement) =>
      [...balancedPlaces(from)].reduce(
        (total, [id, { x }]) => total + Math.abs(x - standing(from, id).x),
        0
      )
    const messy = shaken(arrangement, 60)
    expect(travelled(balanced(messy))).toBeLessThan(travelled(messy) / 2)
  })
})

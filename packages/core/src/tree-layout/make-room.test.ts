import { describe, expect, it } from 'vitest'

import type { EntityId } from '@arbor/protocol/entity-id'

import { DEMO_FAMILY_OPERATIONS } from '../family/demo-family'
import { replayOperations } from '../family/replay-operations'
import { type Arrangement, arrangementOf } from './arrangement'
import { MIN_GAP, makingRoomFor } from './make-room'
import { CARD_WIDTH } from './tree-metrics'

const demoArrangement = (): Arrangement => {
  const family = replayOperations(DEMO_FAMILY_OPERATIONS)
  if (family.status === 'failure') throw new Error('The demo family is refused')
  return arrangementOf(family.data)
}

/** The demo family with these people alone on one row, each at an x, everyone else far below. */
const rowOf = (xs: Readonly<Record<EntityId, number>>): Arrangement => {
  const arrangement = demoArrangement()
  return {
    ...arrangement,
    people: arrangement.people.map((card, index) => {
      const x = xs[card.personId]
      return x === undefined
        ? { ...card, x: index * 1000, y: 9000 }
        : { ...card, x, y: 0 }
    })
  }
}

const STEP = CARD_WIDTH + MIN_GAP

describe('[arrangement] making room for whoever is dropped', () => {
  it('[arrangement] slides aside whoever they cover, who pushes the next one', () => {
    const row = rowOf({
      'jeanne-morel': 900,
      'louis-morel': 0,
      'rene-morel': 150,
      'simone-morel': 150 + STEP
    })

    const places = makingRoomFor(row, {
      places: new Map([['jeanne-morel', { x: 100, y: 10 }]])
    })

    expect(places).toEqual(
      new Map([
        ['jeanne-morel', { x: 100, y: 10 }],
        ['louis-morel', { x: 100 - STEP, y: 0 }],
        ['rene-morel', { x: 100 + STEP, y: 0 }],
        ['simone-morel', { x: 100 + 2 * STEP, y: 0 }]
      ])
    )
  })

  it('[arrangement] lets two people be stuck together, and moves nobody who is far enough', () => {
    const row = rowOf({ 'louis-morel': 0, 'rene-morel': 500 })

    expect(
      makingRoomFor(row, {
        places: new Map([['jeanne-morel', { x: CARD_WIDTH, y: 0 }]])
      })
    ).toEqual(new Map([['jeanne-morel', { x: CARD_WIDTH, y: 0 }]]))
  })

  it('[arrangement] keeps a pushed couple stuck together', () => {
    const row = rowOf({ 'helene-roux': 100 + CARD_WIDTH, 'louis-morel': 100 })

    const places = makingRoomFor(row, {
      places: new Map([['rene-morel', { x: 60, y: 0 }]])
    })

    expect(places.get('louis-morel')?.x).toBe(60 + STEP)
    expect(places.get('helene-roux')?.x).toBe(60 + STEP + CARD_WIDTH)
  })

  it('[arrangement] sends whoever a group covers past the whole group, which keeps its shape', () => {
    const row = rowOf({ 'louis-morel': 40, 'simone-morel': 700 })
    const couple = new Map([
      ['helene-roux', { x: 0, y: 0 }],
      ['rene-morel', { x: CARD_WIDTH + 90, y: 0 }]
    ])

    const places = makingRoomFor(row, { places: couple })

    expect(places).toEqual(
      new Map([...couple, ['louis-morel', { x: CARD_WIDTH + 90 + STEP, y: 0 }]])
    )
  })

  it('[arrangement] leaves nobody covered wherever someone is dropped on a full tree', () => {
    const arrangement = demoArrangement()
    const [held] = arrangement.people
    if (held === undefined) throw new Error('The demo tree is empty')

    for (const target of arrangement.people) {
      if (target.personId === held.personId) continue
      const place = { x: Math.round(target.x) + 30, y: Math.round(target.y) }
      const places = makingRoomFor(arrangement, {
        places: new Map([[held.personId, place]])
      })
      const level = arrangement.people
        .map((card) => places.get(card.personId) ?? card)
        .filter(({ y }) => Math.abs(y - place.y) < 1)
        .map(({ x }) => x)
        .toSorted((left, right) => left - right)
      for (const [index, x] of level.slice(1).entries())
        expect(x - (level[index] ?? 0)).toBeGreaterThanOrEqual(CARD_WIDTH - 1)
    }
  })
})

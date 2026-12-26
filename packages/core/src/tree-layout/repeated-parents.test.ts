import { describe, expect, it } from 'vitest'

import { repeatedParents } from './repeated-parents'
import type { TreeCard, TreeConnector } from './tree-layout'
import { CARD_WIDTH } from './tree-metrics'

const CARD_HEIGHT = 86
const ROW = 200

const card = (personId: string, x: number, row: number): TreeCard => ({
  generation: row + 1,
  isRepeated: false,
  key: personId,
  personId,
  x,
  y: row * ROW
})

const descent = (parentId: string, child: TreeCard): TreeConnector => ({
  childId: child.personId,
  filiations: [
    {
      childId: child.personId,
      id: `${parentId}-${child.personId}`,
      kind: 'birth',
      parentId
    }
  ],
  kind: 'descent',
  points: [
    { x: child.x + CARD_WIDTH / 2, y: ROW - 40 },
    { x: child.x + CARD_WIDTH / 2, y: child.y }
  ]
})

/** A mother with one daughter under her and one far to the right, this many other families in between. */
const farSisters = (familiesBetween: number) => {
  const near = card('near', 0, 1)
  const far = card('far', 200 * (familiesBetween + 1), 1)
  const others = Array.from({ length: familiesBetween }, (_, index) =>
    card(`child-${index}`, 200 * (index + 1), 1)
  )
  return {
    cardHeight: CARD_HEIGHT,
    cards: [
      card('mother', 0, 0),
      near,
      far,
      ...others,
      ...others.map(({ x }, index) => card(`parent-${index}`, x, 0))
    ],
    connectors: [
      descent('mother', near),
      descent('mother', far),
      ...others.map((child, index) => descent(`parent-${index}`, child))
    ]
  }
}

describe('[arrangement] sisters married far apart', () => {
  it('[arrangement] draws their mother again over the far one, as she stands over the near one', () => {
    const [copy, ...rest] = repeatedParents(farSisters(4))

    expect(rest).toEqual([])
    expect(copy?.childIds).toEqual(new Set(['far']))
    expect(copy?.cards).toEqual([
      { ...card('mother', 1000, 0), isRepeated: true, key: 'mother~far' }
    ])
  })

  it('[arrangement] keeps one line while it crosses hardly anyone, or when there is no room for her', () => {
    expect(repeatedParents(farSisters(2))).toEqual([])

    const crowded = farSisters(4)
    expect(
      repeatedParents({
        ...crowded,
        cards: [...crowded.cards, card('neighbour', 1050, 0)]
      })
    ).toEqual([])
  })
})

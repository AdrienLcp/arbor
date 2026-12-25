import { describe, expect, it } from 'vitest'

import {
  COMPACT_CARD_HEIGHT,
  COMPACT_ROW_HEIGHT,
  compactLayout
} from './compact-layout'
import { generatedFamily } from './generated-family'
import { layoutWholeFamily } from './layout-whole-family'
import { CARD_HEIGHT, ROW_HEIGHT } from './tree-metrics'

describe('compactLayout', () => {
  const full = layoutWholeFamily(generatedFamily(300))
  const compact = compactLayout(full)

  it('[compact-layout] keeps every card on its generation’s row, in its column', () => {
    expect(compact.cardHeight).toBe(COMPACT_CARD_HEIGHT)
    expect(compact.cards.map(({ x, y }) => [x, y])).toEqual(
      full.cards.map(({ x, y }) => [x, (y / ROW_HEIGHT) * COMPACT_ROW_HEIGHT])
    )
  })

  it('[compact-layout] keeps a line that leaves a card’s middle, foot or top on it', () => {
    const line = (y: number) =>
      compactLayout({
        cardHeight: CARD_HEIGHT,
        cards: [],
        connectors: [{ kind: 'siblings', points: [{ x: 0, y }] }]
      }).connectors[0]?.points[0]?.y

    expect(line(CARD_HEIGHT / 2)).toBe(COMPACT_CARD_HEIGHT / 2)
    expect(line(CARD_HEIGHT)).toBe(COMPACT_CARD_HEIGHT)
    expect(line(-ROW_HEIGHT)).toBe(-COMPACT_ROW_HEIGHT)
  })

  it('[compact-layout] keeps the heights of lines in order, so none crosses another anew', () => {
    const heights = (layout: typeof full) =>
      layout.connectors.flatMap(({ points }) => points.map(({ y }) => y))
    const pairs = heights(full)
      .map((y, index) => ({ after: heights(compact)[index] ?? 0, y }))
      .toSorted((first, second) => first.y - second.y)

    expect(pairs.map(({ after }) => after)).toEqual(
      pairs
        .map(({ after }) => after)
        .toSorted((first, second) => first - second)
    )
  })
})

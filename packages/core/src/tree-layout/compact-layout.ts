import type { TreeLayout } from './tree-layout'
import { CARD_HEIGHT, ROW_HEIGHT } from './tree-metrics'

/** A sticker printed without its art: a border in its generation's ink over the names and the years. */
export const COMPACT_CARD_HEIGHT = 86
/** Room for the sibling bars and the union brackets, a little closer than between full stickers. */
const ROOM_BETWEEN_COMPACT_ROWS = 96
export const COMPACT_ROW_HEIGHT =
  COMPACT_CARD_HEIGHT + ROOM_BETWEEN_COMPACT_ROWS

const compactY = (y: number): number => {
  const row = Math.floor(y / ROW_HEIGHT)
  const below = y - row * ROW_HEIGHT
  const compactBelow =
    below <= CARD_HEIGHT
      ? (below * COMPACT_CARD_HEIGHT) / CARD_HEIGHT
      : COMPACT_CARD_HEIGHT +
        ((below - CARD_HEIGHT) * ROOM_BETWEEN_COMPACT_ROWS) /
          (ROW_HEIGHT - CARD_HEIGHT)
  return row * COMPACT_ROW_HEIGHT + compactBelow
}

/** The same drawing with stickers lower and rows closer: heights shrink in order, so no line meets a card or a line it did not meet before. */
export const compactLayout = ({
  cards,
  connectors
}: TreeLayout): TreeLayout => ({
  cardHeight: COMPACT_CARD_HEIGHT,
  cards: cards.map((card) => ({ ...card, y: compactY(card.y) })),
  connectors: connectors.map((connector) => ({
    ...connector,
    points: connector.points.map(({ x, y }) => ({ x, y: compactY(y) }))
  }))
})

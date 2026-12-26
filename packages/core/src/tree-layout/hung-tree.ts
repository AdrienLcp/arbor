import type { EntityId } from '@arbor/protocol/entity-id'

import type { RowEnd } from './descendancy-blocks'
import type { TreeCard, TreeConnector } from './tree-layout'
import { CARD_WIDTH, COUSIN_BLOCK_GAP } from './tree-metrics'

/** The children of one couple hanging under a row, from the parents' anchor to the outermost child. */
export type BarSpan = {
  from: number
  generation: number
  /** Whether it leads to the host: that end moves with them, not with the tree. */
  leadsToHost: boolean
  to: number
}

export type TreeDrawing = {
  bars: readonly BarSpan[]
  cards: readonly TreeCard[]
  connectors: readonly TreeConnector[]
}

/**
 * The family someone married in from, ready to hang over them: its host stands
 * at the end of their row facing the tree below, and `draw` can push them
 * further out than their brothers and sisters.
 */
export type HangingTree = {
  draw: (hostReach: number) => TreeDrawing
  hostId: EntityId
  /** Which side of the host's partner it hangs on. */
  side: RowEnd
  topGeneration: number
}

export const joinedDrawings = (
  drawings: readonly TreeDrawing[]
): TreeDrawing => ({
  bars: drawings.flatMap(({ bars }) => bars),
  cards: drawings.flatMap(({ cards }) => cards),
  connectors: drawings.flatMap(({ connectors }) => connectors)
})

export const shiftedDrawing = (
  { bars, cards, connectors }: TreeDrawing,
  distance: number
): TreeDrawing => ({
  bars: bars.map((bar) => ({
    ...bar,
    from: bar.from + distance,
    to: bar.to + distance
  })),
  cards: cards.map((card) => ({ ...card, x: card.x + distance })),
  connectors: connectors.map((connector) => ({
    ...connector,
    points: connector.points.map(({ x, y }) => ({ x: x + distance, y }))
  }))
})

type Extent = { from: number; to: number }
/** How far each row of cards, and each row of bars under it, reaches. */
export type RowExtents = ReadonlyMap<string, Extent>

const extentReacher = () => {
  const extents = new Map<string, Extent>()
  const reach = (row: string, { from, to }: Extent) => {
    const known = extents.get(row)
    extents.set(row, {
      from: Math.min(known?.from ?? from, from),
      to: Math.max(known?.to ?? to, to)
    })
  }
  return { extents, reach }
}

export const joinedExtents = (all: readonly RowExtents[]): RowExtents => {
  const { extents, reach } = extentReacher()
  for (const one of all) {
    for (const [row, extent] of one) reach(row, extent)
  }
  return extents
}

export const rowExtents = ({
  bars,
  cards
}: Pick<TreeDrawing, 'bars' | 'cards'>): RowExtents => {
  const { extents, reach } = extentReacher()
  for (const { generation, x } of cards)
    reach(`cards ${generation}`, { from: x, to: x + CARD_WIDTH })
  for (const { from, generation, to } of bars)
    reach(`bars ${generation}`, { from, to })
  return extents
}

/** How far right `right` must move to clear `left` on every row they share. */
const missingRoom = ({
  left,
  right
}: {
  left: RowExtents
  right: RowExtents
}) =>
  Math.max(
    0,
    ...[...left].map(([row, { to }]) => {
      const facing = right.get(row)
      return facing === undefined ? 0 : to + COUSIN_BLOCK_GAP - facing.from
    })
  )

const isPerson = (card: TreeCard, personId: EntityId) =>
  card.kind === 'person' && card.personId === personId

/**
 * The tree over its host's card in the tree below, clear of `inner`, what
 * stands on the host's partner's side; `missing` is the room it still lacks
 * on the other side, before `outer`. `null` when the tree does not draw them.
 */
export const hungOver = ({
  hostX,
  inner,
  outer,
  tree
}: {
  hostX: number
  inner: RowExtents
  outer: RowExtents
  tree: HangingTree
}): { drawing: TreeDrawing; missing: number } | null => {
  const drawnAtHost = (hostReach: number) => {
    const drawing = tree.draw(hostReach)
    const host = drawing.cards.find((card) => isPerson(card, tree.hostId))
    return host === undefined
      ? null
      : shiftedDrawing(
          {
            ...drawing,
            cards: drawing.cards.filter((card) => card !== host)
          },
          hostX - host.x
        )
  }
  const close = drawnAtHost(0)
  if (close === null) return null

  const movable = rowExtents({
    bars: close.bars.filter(({ leadsToHost }) => !leadsToHost),
    cards: close.cards
  })
  const isLeft = tree.side === 'left'
  const drawing = drawnAtHost(
    isLeft
      ? missingRoom({ left: movable, right: inner })
      : -missingRoom({ left: inner, right: movable })
  )
  if (drawing === null) return null
  const reached = rowExtents(drawing)
  return {
    drawing,
    missing: isLeft
      ? missingRoom({ left: outer, right: reached })
      : missingRoom({ left: reached, right: outer })
  }
}

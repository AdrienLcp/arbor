import type { EntityId } from '@arbor/protocol/entity-id'
import type { Filiation } from '@arbor/protocol/filiation'
import type { Union } from '@arbor/protocol/union'

import { CARD_HEIGHT } from './tree-metrics'

export type TreePoint = { x: number; y: number }

type CardPlacement = {
  generation: number
  /** Unique across the layout. */
  key: string
  /** Top-left corner. */
  x: number
  y: number
}

/** A person's sticker on the canvas. */
export type TreeCard = CardPlacement & {
  /** The person is drawn elsewhere already: a second link reaches them. */
  isRepeated: boolean
  personId: EntityId
}

/** A line on the canvas, as a polyline of orthogonal segments. */
export type TreeConnector =
  | {
      /** Drawn elsewhere already, words and all: the couple stands a second time over far children. */
      isRepeated?: true
      kind: 'union'
      points: readonly TreePoint[]
      /** `null` between parents with no recorded union. */
      union: Union | null
    }
  | { kind: 'siblings'; points: readonly TreePoint[] }
  | {
      childId: EntityId
      /** Every filiation of the child to the parents above: a child born to one and adopted by the other carries both. */
      filiations: readonly Filiation[]
      kind: 'descent'
      points: readonly TreePoint[]
    }

export type TreeLayout = {
  /** The same for every card: a full sticker's, or a compact one's. */
  cardHeight: number
  cards: readonly TreeCard[]
  connectors: readonly TreeConnector[]
}

export const EMPTY_TREE_LAYOUT: TreeLayout = {
  cardHeight: CARD_HEIGHT,
  cards: [],
  connectors: []
}

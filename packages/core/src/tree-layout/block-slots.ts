import type { EntityId } from '@arbor/protocol/entity-id'

import type { FamilyLineage } from './family-lineage'
import type { TreeCard } from './tree-layout'
import { type ExtraGaps, slotLeft } from './tree-metrics'

/** One person's place in a row of cards drawn together. */
export type BlockSlot = {
  /** Already drawn elsewhere in the layout. */
  isRepeated: boolean
  personId: EntityId
}

/** The cards of a block whose first slot starts at `left`; `blockKey` keeps the keys of repeats unique. */
export const slotCards = ({
  blockKey,
  extraGaps,
  left,
  lineage,
  slots,
  y
}: {
  blockKey: string
  extraGaps?: ExtraGaps
  left: number
  lineage: FamilyLineage
  slots: readonly BlockSlot[]
  y: number
}): TreeCard[] =>
  slots.map(({ isRepeated, personId }, index) => ({
    generation: lineage.generationOf(personId),
    isRepeated,
    key: isRepeated ? `${personId}@${blockKey}` : personId,
    personId,
    x: slotLeft({ extraGaps, index, left }),
    y
  }))

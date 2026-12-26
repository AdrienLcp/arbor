import type { EntityId } from '@arbor/protocol/entity-id'

import type { DescendancyBlock } from './descendancy-blocks'

/** From `root` down to the first block that matches, both included; empty when none does. */
export const pathToBlock = (
  root: DescendancyBlock,
  matches: (block: DescendancyBlock) => boolean
): readonly DescendancyBlock[] => {
  if (matches(root)) return [root]
  for (const child of root.childBlocks) {
    const below = pathToBlock(child, matches)
    if (below.length > 0) return [root, ...below]
  }
  return []
}

/** Whether the block draws the person as a partner of its own one, and not as a repeat. */
export const drawsPartner =
  (personId: EntityId) =>
  ({ selfSlotIndex, slots }: DescendancyBlock) =>
    slots.some(
      (slot, index) =>
        index !== selfSlotIndex &&
        slot.kind === 'person' &&
        !slot.isRepeated &&
        slot.personId === personId
    )

/** Every block from `root` down, a parent before its children and those left to right. */
export const blocksFrom = (
  root: DescendancyBlock
): readonly DescendancyBlock[] => [
  root,
  ...root.childBlocks.flatMap(blocksFrom)
]

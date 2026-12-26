import type { EntityId } from '@arbor/protocol/entity-id'
import type { Filiation } from '@arbor/protocol/filiation'
import type { Union } from '@arbor/protocol/union'

/** The oldest generation of a tree. */
export const FIRST_GENERATION = 1

type Lineage = {
  filiations: Iterable<Filiation>
  personIds: Iterable<EntityId>
  unions: Iterable<Union>
}

/**
 * Each person's generation, counted from the oldest: a child is one below its
 * parents and partners share a row, so whoever married in brings their parents,
 * brothers and sisters along to the matching rows.
 * A marriage across generations (an uncle and his niece) cannot satisfy both:
 * filiations win, then the partner standing higher comes down, with their
 * descendants. A person married to their own ancestor would come down forever,
 * so no generation goes deeper than the family is large.
 */
export const generationNumbers = ({
  filiations,
  personIds,
  unions
}: Lineage): ReadonlyMap<EntityId, number> => {
  const generations = new Map<EntityId, number>()
  /** The people whose rows are already tied together, and so move as one. */
  const groups = new Map<EntityId, EntityId[]>()
  for (const personId of personIds) {
    generations.set(personId, FIRST_GENERATION)
    groups.set(personId, [personId])
  }

  const links = [...filiations]
  const couples = [...unions].map(({ partnerIds }) => partnerIds)
  const deepestPossible = generations.size

  const shift = (group: readonly EntityId[], rows: number) => {
    for (const personId of group) {
      generations.set(
        personId,
        (generations.get(personId) ?? FIRST_GENERATION) + rows
      )
    }
  }

  const tie = (upperId: EntityId, lowerId: EntityId, rowsBelow: number) => {
    const upper = generations.get(upperId)
    const lower = generations.get(lowerId)
    const upperGroup = groups.get(upperId)
    const lowerGroup = groups.get(lowerId)
    if (
      upper === undefined ||
      lower === undefined ||
      upperGroup === undefined ||
      lowerGroup === undefined ||
      upperGroup === lowerGroup
    ) {
      return
    }
    shift(lowerGroup, upper + rowsBelow - lower)
    upperGroup.push(...lowerGroup)
    for (const personId of lowerGroup) groups.set(personId, upperGroup)
  }

  for (const { childId, parentId } of links) tie(parentId, childId, 1)
  for (const [first, second] of couples) {
    if (second !== null) tie(first, second, 0)
  }

  for (const group of new Set(groups.values())) {
    const oldest = Math.min(
      ...group.map((personId) => generations.get(personId) ?? FIRST_GENERATION)
    )
    shift(group, FIRST_GENERATION - oldest)
  }

  const pushDown = (personId: EntityId, atLeast: number): boolean => {
    const current = generations.get(personId)
    if (
      current === undefined ||
      current >= atLeast ||
      atLeast > deepestPossible
    ) {
      return false
    }
    generations.set(personId, atLeast)
    return true
  }

  for (let hasMoved = true; hasMoved; ) {
    hasMoved = false

    for (const { childId, parentId } of links) {
      const parent = generations.get(parentId)
      if (parent !== undefined && pushDown(childId, parent + 1)) hasMoved = true
    }

    for (const [first, second] of couples) {
      if (second === null) continue
      const lower = Math.max(
        generations.get(first) ?? FIRST_GENERATION,
        generations.get(second) ?? FIRST_GENERATION
      )
      if (pushDown(first, lower)) hasMoved = true
      if (pushDown(second, lower)) hasMoved = true
    }
  }

  return generations
}

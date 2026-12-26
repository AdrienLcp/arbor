import type { EntityId } from '@arbor/protocol/entity-id'
import type { Ink } from '@arbor/protocol/ink'
import type { Person } from '@arbor/protocol/person'

import { personName } from '@/features/people/person-name'

/** Who each colour already in the tree is known by: the first person it was chosen for, else the first of the branch it was given to. A colour only nameless people wear has none. */
export const inkWearers = (
  persons: readonly Person[],
  inks: ReadonlyMap<EntityId, Ink>
): ReadonlyMap<Ink, string> => {
  const wearers = persons.flatMap((person) => {
    const ink = inks.get(person.id)
    const name = person.givenNames || personName(person)
    return ink === undefined || name === null
      ? []
      : [{ ink, isChosen: person.ink === ink, name }]
  })
  return new Map(
    [...Map.groupBy(wearers, ({ ink }) => ink)].flatMap(([ink, group]) => {
      const head = group.find(({ isChosen }) => isChosen) ?? group[0]
      return head === undefined ? [] : [[ink, head.name] as const]
    })
  )
}

import type { EntityId } from '@arbor/protocol/entity-id'
import type { Filiation } from '@arbor/protocol/filiation'
import { INKS, type Ink } from '@arbor/protocol/ink'
import type { Person } from '@arbor/protocol/person'
import type { Union } from '@arbor/protocol/union'

const [FIRST_INK] = INKS

const surnamesOf = ({ birthSurname, surname }: Person): string[] =>
  [surname, birthSurname ?? '']
    .filter((name) => name !== '')
    .map((name) => name.toLocaleLowerCase('fr'))

/** Whether a parent hands their branch down: a step-parent or a foster parent does only when no other is known. */
const isOwnParent = ({ kind }: Filiation) =>
  kind !== 'step' && kind !== 'foster'

/**
 * The ink of everyone's sticker. A colour someone chose is theirs, and that
 * of whoever hangs from them: their descendants, and partners recorded
 * without parents. Everyone else takes the colour of their branch, the people
 * who share the same forebears: whoever married in is of their partner's
 * branch until their own parents are recorded, which starts another.
 *
 * shortcut: branches take the inks in the order their first person was
 * recorded, so a new branch may shift the next ones' unchosen colours;
 * record each branch's ink if families complain.
 */
export const familyInks = ({
  filiations,
  persons,
  unions
}: {
  filiations: readonly Filiation[]
  /** The people to colour, in the order they were recorded; links to anyone else are ignored. */
  persons: readonly Person[]
  unions: readonly Union[]
}): ReadonlyMap<EntityId, Ink> => {
  const people = new Map(persons.map((person) => [person.id, person]))
  const parentLinks = Map.groupBy(
    filiations.filter(({ parentId }) => people.has(parentId)),
    ({ childId }) => childId
  )
  /** The parent whose branch a person belongs to: the one whose surname they carry, else the first recorded. */
  const parentOf = (person: Person): Person | undefined => {
    const links = parentLinks.get(person.id) ?? []
    const own = links.filter(isOwnParent)
    const parents = (own.length > 0 ? own : links).flatMap(
      ({ parentId }) => people.get(parentId) ?? []
    )
    const names = new Set(surnamesOf(person))
    return (
      parents.find((parent) =>
        surnamesOf(parent).some((name) => names.has(name))
      ) ?? parents[0]
    )
  }
  const ranks = new Map(persons.map(({ id }, rank) => [id, rank]))
  const rankOf = (personId: EntityId) => ranks.get(personId) ?? 0
  const parents = new Map(
    persons.map((person) => [person.id, parentOf(person)])
  )
  const partnersOf = (personId: EntityId): Person[] =>
    unions.flatMap(({ partnerIds }) =>
      partnerIds.includes(personId)
        ? partnerIds.flatMap((id) =>
            id === null || id === personId ? [] : (people.get(id) ?? [])
          )
        : []
    )

  /** The partners whose branch a person without parents belongs to. Someone recorded before their partner's parents was there first: those parents start a branch of their own, and leave them theirs. */
  const hostsOf = (person: Person): Person[] =>
    partnersOf(person.id).filter((partner) => {
      const parent = parents.get(partner.id)
      return parent === undefined || rankOf(parent.id) < rankOf(person.id)
    })

  /** Everyone's branch, each pointing at a member recorded earlier until the first one, who points at nobody. */
  const pointers = new Map<EntityId, EntityId>()
  const branchOf = (personId: EntityId): EntityId => {
    const next = pointers.get(personId)
    return next === undefined ? personId : branchOf(next)
  }
  const join = (first: EntityId, second: EntityId) => {
    const [earlier, later] = [branchOf(first), branchOf(second)].toSorted(
      (left, right) => rankOf(left) - rankOf(right)
    )
    if (earlier !== undefined && later !== undefined && earlier !== later)
      pointers.set(later, earlier)
  }
  for (const person of persons) {
    const anchor = parents.get(person.id) ?? hostsOf(person)[0]
    if (anchor !== undefined) join(person.id, anchor.id)
  }
  const branches = [...new Set(persons.map(({ id }) => branchOf(id)))]
  const branchInk = (personId: EntityId): Ink =>
    INKS[branches.indexOf(branchOf(personId)) % INKS.length] ?? FIRST_INK

  /** The chosen colour that reaches a person, `null` when none does. `below` stops a loop of links nobody should have recorded. */
  const chosenInk = (
    person: Person,
    below: ReadonlySet<EntityId> = new Set()
  ): Ink | null => {
    if (person.ink !== null) return person.ink
    if (below.has(person.id)) return null
    const seen = new Set([...below, person.id])
    const parent = parents.get(person.id)
    if (parent !== undefined) return chosenInk(parent, seen)
    for (const partner of hostsOf(person)) {
      const ink =
        parents.get(partner.id) === undefined
          ? partner.ink
          : chosenInk(partner, seen)
      if (ink !== null) return ink
    }
    return null
  }

  return new Map(
    persons.map((person) => [
      person.id,
      chosenInk(person) ?? branchInk(person.id)
    ])
  )
}

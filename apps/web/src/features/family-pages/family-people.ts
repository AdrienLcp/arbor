import type { EntityId } from '@arbor/protocol/entity-id'
import type { FamilySnapshot } from '@arbor/protocol/family'
import { INKS, type Ink } from '@arbor/protocol/ink'
import type { Person } from '@arbor/protocol/person'

import { familyInks } from '@arbor/core/family/family-inks'
import { generationNumbers } from '@arbor/core/family/generation-numbers'
import { isLiving } from '@arbor/core/family/is-living'

/** A person as a list shows them: with their generation, the ink of their sticker, and whether they are still living. */
export type ListedPerson = {
  generation: number
  ink: Ink
  isLiving: boolean
  person: Person
}

const [FIRST_INK] = INKS

/** The colour of everyone's sticker, the bin left out. */
export const inksOf = ({
  binnedPersonIds,
  filiations,
  persons,
  unions
}: FamilySnapshot): ReadonlyMap<EntityId, Ink> => {
  const binned = new Set(binnedPersonIds)
  return familyInks({
    filiations,
    persons: persons.filter(({ id }) => !binned.has(id)),
    unions
  })
}

/** Names are French data: they sort the French way whatever language the interface speaks. */
const FRENCH_NAMES = new Intl.Collator('fr', { sensitivity: 'base' })

const byName = (first: ListedPerson, second: ListedPerson): number =>
  FRENCH_NAMES.compare(first.person.surname, second.person.surname) ||
  FRENCH_NAMES.compare(first.person.givenNames, second.person.givenNames)

const byGenerationThenName = (
  first: ListedPerson,
  second: ListedPerson
): number => first.generation - second.generation || byName(first, second)

/** Everyone in the family who is not in the bin, oldest generation first, by name within it. */
export const listedPeople = (
  family: FamilySnapshot,
  today: Temporal.PlainDate
): ListedPerson[] => {
  const binned = new Set(family.binnedPersonIds)
  const people = family.persons.filter(({ id }) => !binned.has(id))
  const generations = generationNumbers({
    filiations: family.filiations,
    personIds: people.map(({ id }) => id),
    unions: family.unions
  })
  const inks = inksOf(family)

  return people
    .map((person) => ({
      generation: generations.get(person.id) ?? 1,
      ink: inks.get(person.id) ?? FIRST_INK,
      isLiving: isLiving(person, today),
      person
    }))
    .toSorted(byGenerationThenName)
}

/** Everyone in the bin, by name, each with the generation they hold in the tree once taken out. */
export const binnedPeople = (
  family: FamilySnapshot,
  today: Temporal.PlainDate
): ListedPerson[] => {
  const binned = new Set(family.binnedPersonIds)
  const generations = generationNumbers({
    filiations: family.filiations,
    personIds: family.persons.map(({ id }) => id),
    unions: family.unions
  })
  const inks = familyInks(family)

  return family.persons
    .filter(({ id }) => binned.has(id))
    .map((person) => ({
      generation: generations.get(person.id) ?? 1,
      ink: inks.get(person.id) ?? FIRST_INK,
      isLiving: isLiving(person, today),
      person
    }))
    .toSorted(byName)
}

/** Every surname held in the family, at birth or since, by name; the bin's are left out. */
export const knownSurnames = (family: FamilySnapshot): string[] => {
  const binned = new Set(family.binnedPersonIds)
  const surnames = family.persons
    .filter(({ id }) => !binned.has(id))
    .flatMap(({ birthSurname, surname }) => [surname, birthSurname ?? ''])
    .filter((surname) => surname !== '')

  return [...new Set(surnames)].toSorted(FRENCH_NAMES.compare)
}

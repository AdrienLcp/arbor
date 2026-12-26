import { describe, expect, it } from 'vitest'

import type { Filiation } from '@arbor/protocol/filiation'
import type { Ink } from '@arbor/protocol/ink'
import type { Person } from '@arbor/protocol/person'
import type { Union } from '@arbor/protocol/union'

import { familyInks } from './family-inks'

const person = (
  id: string,
  surname: string,
  ink: Ink | null = null
): Person => ({
  birth: null,
  birthSurname: null,
  death: null,
  givenNames: id,
  id,
  ink,
  livingOverride: null,
  notes: '',
  place: null,
  portraitPhotoId: null,
  sex: 'unknown',
  surname
})

const couple = (first: string, second: string): Union => ({
  end: null,
  id: `${first}-${second}`,
  kind: 'marriage',
  partnerIds: [first, second],
  start: null
})

const child = (childId: string, ...parentIds: string[]): Filiation[] =>
  parentIds.map((parentId) => ({
    childId,
    id: `${parentId}-${childId}`,
    kind: 'birth',
    parentId
  }))

/** Paul and his ex-wife Anne, their son Léo, Léo's partner Zoé and their daughter Mia. */
const PEOPLE = [
  person('paul', 'Morel'),
  person('anne', 'Durand'),
  person('leo', 'Morel'),
  person('zoe', 'Petit'),
  person('mia', 'Morel')
]
const UNIONS = [couple('paul', 'anne'), couple('leo', 'zoe')]
const FILIATIONS = [
  ...child('leo', 'anne', 'paul'),
  ...child('mia', 'leo', 'zoe')
]

const inksOf = (family: Parameters<typeof familyInks>[0]) =>
  Object.fromEntries(familyInks(family))

const withInk = (id: string, ink: Ink) =>
  PEOPLE.map((someone) => (someone.id === id ? { ...someone, ink } : someone))

describe('familyInks', () => {
  it('[family-inks] gives one colour to a family and whoever married into it', () => {
    const inks = inksOf({
      filiations: FILIATIONS,
      persons: PEOPLE,
      unions: UNIONS
    })

    expect(new Set(Object.values(inks))).toEqual(new Set(['ochre']))
  })

  it("[family-inks] gives the ex-wife's side its own colour once her parents are added, the children keeping their surname's", () => {
    const inks = inksOf({
      filiations: [
        ...FILIATIONS,
        ...child('anne', 'rene'),
        ...child('lise', 'rene')
      ],
      persons: [...PEOPLE, person('rene', 'Durand'), person('lise', 'Durand')],
      unions: UNIONS
    })

    expect(inks).toEqual({
      anne: 'vermilion',
      leo: 'ochre',
      lise: 'vermilion',
      mia: 'ochre',
      paul: 'ochre',
      rene: 'vermilion',
      zoe: 'ochre'
    })
  })

  it('[family-inks] hands a chosen colour to partners and descendants, not upwards', () => {
    const inks = inksOf({
      filiations: FILIATIONS,
      persons: withInk('leo', 'green'),
      unions: UNIONS
    })

    expect(inks).toEqual({
      anne: 'ochre',
      leo: 'green',
      mia: 'green',
      paul: 'ochre',
      zoe: 'green'
    })
  })

  it("[family-inks] follows a chosen colour to an in-law's other partner", () => {
    const inks = inksOf({
      filiations: FILIATIONS,
      persons: [...withInk('leo', 'green'), person('lise', 'Roy')],
      unions: [...UNIONS, couple('zoe', 'lise')]
    })

    expect(inks).toMatchObject({ lise: 'green', zoe: 'green' })
  })

  it('[family-inks] lets anyone differ from the branch they hang from', () => {
    const inks = inksOf({
      filiations: FILIATIONS,
      persons: withInk('leo', 'green').map((someone) =>
        someone.id === 'mia' ? { ...someone, ink: 'violet' } : someone
      ),
      unions: UNIONS
    })

    expect(inks).toMatchObject({ leo: 'green', mia: 'violet', zoe: 'green' })
  })

  it('[family-inks] survives links that loop', () => {
    const inks = inksOf({
      filiations: [...child('paul', 'leo'), ...child('leo', 'paul')],
      persons: PEOPLE,
      unions: UNIONS
    })

    expect(Object.keys(inks)).toHaveLength(PEOPLE.length)
  })
})

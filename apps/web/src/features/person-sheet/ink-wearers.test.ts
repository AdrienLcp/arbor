import { expect, it } from 'vitest'

import type { Ink } from '@arbor/protocol/ink'
import type { Person } from '@arbor/protocol/person'

import { inkWearers } from './ink-wearers'

const person = (id: string, givenNames: string, ink: Ink | null): Person => ({
  birth: null,
  birthSurname: null,
  death: null,
  givenNames,
  id,
  ink,
  livingOverride: null,
  notes: '',
  place: null,
  portraitPhotoId: null,
  sex: 'unknown',
  surname: ''
})

it('[ink-wearers] names a colour after whom it was chosen for, else the first who wears it, never the nameless', () => {
  const wearers = inkWearers(
    [
      person('claire', 'Claire', null),
      person('pierre', 'Pierre', 'green'),
      person('auguste', 'Auguste', null),
      person('marie', 'Marie', null),
      person('nobody', '', 'blue')
    ],
    new Map<string, Ink>([
      ['claire', 'green'],
      ['pierre', 'green'],
      ['auguste', 'ochre'],
      ['marie', 'ochre'],
      ['nobody', 'blue']
    ])
  )

  expect(Object.fromEntries(wearers)).toEqual({
    green: 'Pierre',
    ochre: 'Auguste'
  })
})

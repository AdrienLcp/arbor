import { describe, expect, it } from 'vitest'

import type { Person } from '@arbor/protocol/person'
import type { Photo } from '@arbor/protocol/photo'

import {
  photoAdditionOperations,
  photoRemovalOperations,
  photoWithdrawalOperations,
  portraitOperation
} from './photo-addition'

const jeanne: Person = {
  birth: null,
  birthSurname: null,
  death: null,
  givenNames: 'Jeanne',
  id: 'jeanne',
  ink: null,
  livingOverride: null,
  notes: '',
  place: null,
  portraitPhotoId: 'old-portrait',
  sex: 'female',
  surname: 'Morel'
}

const wedding: Photo = {
  caption: 'Le mariage, 1931',
  date: null,
  framing: null,
  id: 'wedding',
  personId: 'jeanne'
}

describe('photoAdditionOperations', () => {
  it('records the photo before the portrait that points at it', () => {
    expect(
      photoAdditionOperations({
        asPortrait: true,
        person: jeanne,
        photo: wedding
      })
    ).toEqual([
      { photo: wedding, type: 'photo.create' },
      {
        after: { portraitPhotoId: 'wedding' },
        before: { portraitPhotoId: 'old-portrait' },
        personId: 'jeanne',
        type: 'person.update'
      }
    ])
  })

  it('leaves the portrait alone for a photo kept aside', () => {
    expect(
      photoAdditionOperations({
        asPortrait: false,
        person: jeanne,
        photo: wedding
      })
    ).toEqual([{ photo: wedding, type: 'photo.create' }])
  })
})

describe('photoWithdrawalOperations', () => {
  it('gives the old portrait back before removing the photo', () => {
    expect(
      photoWithdrawalOperations({
        asPortrait: true,
        person: jeanne,
        photo: wedding
      })
    ).toEqual([
      {
        after: { portraitPhotoId: 'old-portrait' },
        before: { portraitPhotoId: 'wedding' },
        personId: 'jeanne',
        type: 'person.update'
      },
      { photo: wedding, type: 'photo.remove' }
    ])
  })
})

describe('portraitOperation', () => {
  it('changes nothing for the photo already on the sticker', () => {
    expect(portraitOperation(jeanne, 'old-portrait')).toBeNull()
  })
})

describe('photoRemovalOperations', () => {
  it('takes the portrait off the sticker before removing it', () => {
    const portrait = { ...wedding, id: 'old-portrait' }
    expect(photoRemovalOperations(jeanne, portrait)).toEqual([
      {
        after: { portraitPhotoId: null },
        before: { portraitPhotoId: 'old-portrait' },
        personId: 'jeanne',
        type: 'person.update'
      },
      { photo: portrait, type: 'photo.remove' }
    ])
  })

  it('removes any other photo alone', () => {
    expect(photoRemovalOperations(jeanne, wedding)).toEqual([
      { photo: wedding, type: 'photo.remove' }
    ])
  })
})

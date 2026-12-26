import { describe, expect, it } from 'vitest'

import type { Filiation } from '@arbor/protocol/filiation'
import type { Union } from '@arbor/protocol/union'

import { generationNumbers } from './generation-numbers'

const childOf = (childId: string, parentId: string): Filiation => ({
  childId,
  id: `${parentId}>${childId}`,
  kind: 'birth',
  parentId
})

const couple = (first: string, second: string | null): Union => ({
  end: null,
  id: `${first}+${second}`,
  kind: 'marriage',
  partnerIds: [first, second],
  start: null
})

describe('[generations] numbering a family from the oldest', () => {
  it('[generations] counts a child one below its parent', () => {
    const generations = generationNumbers({
      filiations: [childOf('paul', 'louis'), childOf('lea', 'paul')],
      personIds: ['louis', 'paul', 'lea'],
      unions: []
    })

    expect(Object.fromEntries(generations)).toEqual({
      lea: 3,
      louis: 1,
      paul: 2
    })
  })

  it('[generations] places someone who married in beside their partner', () => {
    const generations = generationNumbers({
      filiations: [childOf('paul', 'louis'), childOf('lea', 'paul')],
      personIds: ['louis', 'paul', 'lea', 'marie'],
      unions: [couple('paul', 'marie')]
    })

    expect(generations.get('marie')).toBe(2)
  })

  it('[generations] counts a child below its lowest parent', () => {
    const generations = generationNumbers({
      filiations: [
        childOf('paul', 'louis'),
        childOf('lea', 'paul'),
        childOf('lea', 'anne')
      ],
      personIds: ['louis', 'paul', 'anne', 'lea'],
      unions: []
    })

    expect(generations.get('lea')).toBe(3)
  })

  it('[generations] places the parents of someone who married in one row above them', () => {
    const generations = generationNumbers({
      filiations: [
        childOf('paul', 'louis'),
        childOf('lea', 'paul'),
        childOf('marc', 'jacques'),
        childOf('marc', 'odette')
      ],
      personIds: ['louis', 'paul', 'lea', 'marc', 'jacques', 'odette'],
      unions: [couple('lea', 'marc'), couple('jacques', 'odette')]
    })

    expect(Object.fromEntries(generations)).toEqual({
      jacques: 2,
      lea: 3,
      louis: 1,
      marc: 3,
      odette: 2,
      paul: 2
    })
  })

  it('[generations] keeps half-siblings on one row', () => {
    const generations = generationNumbers({
      filiations: [
        childOf('paul', 'louis'),
        childOf('lea', 'paul'),
        childOf('lea', 'anne'),
        childOf('tom', 'anne')
      ],
      personIds: ['louis', 'paul', 'lea', 'anne', 'tom'],
      unions: []
    })

    expect(Object.fromEntries(generations)).toEqual({
      anne: 2,
      lea: 3,
      louis: 1,
      paul: 2,
      tom: 3
    })
  })

  it('[generations] moves the whole family of someone who married in, siblings included', () => {
    const generations = generationNumbers({
      filiations: [
        childOf('paul', 'louis'),
        childOf('lea', 'paul'),
        childOf('marc', 'jacques'),
        childOf('odette', 'jacques'),
        childOf('zoe', 'odette')
      ],
      personIds: [
        'jacques',
        'lea',
        'louis',
        'marc',
        'odette',
        'paul',
        'rose',
        'zoe'
      ],
      unions: [couple('rose', 'lea'), couple('lea', 'marc')]
    })

    expect(Object.fromEntries(generations)).toEqual({
      jacques: 2,
      lea: 3,
      louis: 1,
      marc: 3,
      odette: 3,
      paul: 2,
      rose: 3,
      zoe: 4
    })
  })

  it('[generations] lowers only the uncle who married his niece, and their child', () => {
    const generations = generationNumbers({
      filiations: [
        childOf('paul', 'louis'),
        childOf('jacques', 'louis'),
        childOf('lea', 'paul'),
        childOf('tom', 'jacques'),
        childOf('tom', 'lea')
      ],
      personIds: ['louis', 'paul', 'jacques', 'lea', 'tom'],
      unions: [couple('jacques', 'lea')]
    })

    expect(Object.fromEntries(generations)).toEqual({
      jacques: 3,
      lea: 3,
      louis: 1,
      paul: 2,
      tom: 4
    })
  })

  it('[generations] ends on partners from different generations', () => {
    const generations = generationNumbers({
      filiations: [childOf('paul', 'louis')],
      personIds: ['louis', 'paul'],
      unions: [couple('louis', 'paul'), couple('paul', null)]
    })

    expect(Math.max(...generations.values())).toBeLessThanOrEqual(2)
  })
})

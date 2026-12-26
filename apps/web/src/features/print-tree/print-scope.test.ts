import { describe, expect, it } from 'vitest'

import { DEMO_FAMILY_OPERATIONS } from '@arbor/core/family/demo-family'
import { replayOperations } from '@arbor/core/family/replay-operations'
import { placeAt } from '@arbor/core/tree-layout/arrangement'
import type { TreeLayout } from '@arbor/core/tree-layout/tree-layout'

import { layoutOfPrintScope } from './print-scope'

const demoFamily = () => {
  const family = replayOperations(DEMO_FAMILY_OPERATIONS)
  if (family.status === 'failure') throw new Error('The demo family is refused')
  return family.data
}

const WITH_PHOTOS = { isCompact: false, startingPersonIds: [] }

const drawnPersonIds = (layout: TreeLayout) =>
  new Set(layout.cards.map(({ personId }) => personId))

describe('[print] who a print carries', () => {
  it('[print] prints the ancestors of someone up to the founders, and none of their cousins', () => {
    const drawn = drawnPersonIds(
      layoutOfPrintScope(
        demoFamily(),
        {
          depth: 'all',
          kind: 'ancestors',
          personId: 'lucie-morel'
        },
        WITH_PHOTOS
      )
    )

    expect(drawn).toContain('auguste-morel')
    expect(drawn).toContain('helene-roux')
    expect(drawn).not.toContain('noah-morel')
    expect(drawn).not.toContain('michel-morel')
  })

  it('[print] stops the ancestors at the chosen depth', () => {
    const drawn = drawnPersonIds(
      layoutOfPrintScope(
        demoFamily(),
        {
          depth: 2,
          kind: 'ancestors',
          personId: 'lucie-morel'
        },
        WITH_PHOTOS
      )
    )

    expect(drawn).toContain('pierre-morel')
    expect(drawn).not.toContain('louis-morel')
  })

  it('[print] prints the descendants of someone, and none of their parents', () => {
    const drawn = drawnPersonIds(
      layoutOfPrintScope(
        demoFamily(),
        {
          depth: 'all',
          kind: 'descendants',
          personId: 'pierre-morel'
        },
        WITH_PHOTOS
      )
    )

    expect(drawn).toContain('anne-morel')
    expect(drawn).toContain('lucie-morel')
    expect(drawn).not.toContain('louis-morel')
    expect(drawn).not.toContain('noah-morel')
  })

  it('[print] prints people where the family moved them', () => {
    const family = demoFamily()
    const lucie = family.persons.get('lucie-morel')
    if (lucie === undefined) throw new Error('Lucie is missing')
    const place = { x: 4000, y: 2000 }
    const arranged = {
      ...family,
      persons: new Map([...family.persons, [lucie.id, { ...lucie, place }]])
    }

    const { cardHeight, cards } = layoutOfPrintScope(
      arranged,
      {
        kind: 'whole'
      },
      WITH_PHOTOS
    )
    const printed = cards.find(({ key }) => key === lucie.id)

    expect(printed && placeAt(printed, cardHeight)).toEqual(place)
  })

  it('[print] falls back to the whole family when the person is gone', () => {
    const family = demoFamily()

    expect(
      layoutOfPrintScope(
        family,
        {
          depth: 3,
          kind: 'descendants',
          personId: 'nobody'
        },
        WITH_PHOTOS
      )
    ).toEqual(layoutOfPrintScope(family, { kind: 'whole' }, WITH_PHOTOS))
  })

  it('[print] without photos, lowers the stickers and keeps everyone', () => {
    const family = demoFamily()
    const whole = { kind: 'whole' } as const
    const full = layoutOfPrintScope(family, whole, WITH_PHOTOS)
    const compact = layoutOfPrintScope(family, whole, {
      ...WITH_PHOTOS,
      isCompact: true
    })

    expect(compact.cardHeight).toBeLessThan(full.cardHeight)
    expect(drawnPersonIds(compact)).toEqual(drawnPersonIds(full))
  })
})

import { describe, expect, it } from 'vitest'

import type { Union } from '@arbor/protocol/union'

import { startingChoices } from './starting-choices'

const union = (id: string, partnerIds: Union['partnerIds']): Union => ({
  end: null,
  id,
  kind: 'marriage',
  partnerIds,
  start: null
})

describe('startingChoices', () => {
  it('[starting-couple] offers each couple once, then whoever has no partner in the tree', () => {
    expect(
      startingChoices({
        personIds: ['paul', 'anne', 'rose', 'leo', 'zoe'],
        unions: [
          union('first', ['paul', 'anne']),
          union('second', ['paul', 'rose']),
          union('unknown-partner', ['leo', null]),
          union('partner-in-the-bin', ['zoe', 'binned'])
        ]
      })
    ).toEqual([
      { id: 'first', personIds: ['paul', 'anne'] },
      { id: 'second', personIds: ['paul', 'rose'] },
      { id: 'leo', personIds: ['leo'] },
      { id: 'zoe', personIds: ['zoe'] }
    ])
  })
})

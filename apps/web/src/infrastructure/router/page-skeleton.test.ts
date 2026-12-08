import { describe, expect, it } from 'vitest'

import { hasPageSkeleton } from './page-skeleton'

const FAMILY = '/f/1111222233334444'

describe('page skeleton', () => {
  it('[page-skeleton] draws the skeleton of a page outside a family and inside one', () => {
    expect(hasPageSkeleton({ pathname: '/legal', search: '' })).toBe(true)
    expect(hasPageSkeleton({ pathname: `${FAMILY}/history`, search: '' })).toBe(
      true
    )
    expect(
      hasPageSkeleton({ pathname: `${FAMILY}/history`, search: '?person=a' })
    ).toBe(true)
  })

  it('[page-skeleton] draws none for an address no page answers, so the page being left stays up', () => {
    expect(hasPageSkeleton({ pathname: '/nothing-here', search: '' })).toBe(
      false
    )
    expect(
      hasPageSkeleton({ pathname: `${FAMILY}/nothing-here`, search: '' })
    ).toBe(false)
  })
})

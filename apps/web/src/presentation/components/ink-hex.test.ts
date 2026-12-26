import { expect, it } from 'vitest'

import { INKS } from '@arbor/protocol/ink'

import { hexOfInk, inkOfHex } from './ink-hex'

it('[ink-hex] gives an album colour picked again its own name, and keeps any other as picked', () => {
  for (const ink of INKS)
    expect(inkOfHex(hexOfInk(ink).toUpperCase())).toBe(ink)

  expect(inkOfHex('#7A3CFF')).toBe('#7a3cff')
  expect(hexOfInk('#7a3cff')).toBe('#7a3cff')
  expect(inkOfHex('purple')).toBeNull()
})

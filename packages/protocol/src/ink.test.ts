import { expect, it } from 'vitest'

import { inkSchema } from './ink.ts'

it('[ink] takes the album’s colours and any lowercase hex, nothing a stylesheet could be injected with', () => {
  for (const ink of ['ochre', 'violet', '#7a3cff', '#000000'])
    expect(inkSchema.safeParse(ink).success, ink).toBe(true)

  for (const ink of [
    '',
    'red',
    '#7A3CFF',
    '#7a3',
    '#7a3cff00',
    '7a3cff',
    '#7a3cff;color:red',
    'x#7a3cff'
  ])
    expect(inkSchema.safeParse(ink).success, ink).toBe(false)
})

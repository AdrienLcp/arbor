import { describe, expect, it } from 'vitest'

import { hasRoomForWords } from './union-marks'

describe('hasRoomForWords', () => {
  it.each([
    [
      'partners apart',
      [
        [112, 40],
        [208, 40]
      ],
      true
    ],
    [
      'partners stuck side by side',
      [
        [112, 40],
        [112, 40]
      ],
      false
    ],
    [
      'partners stuck one above the other',
      [
        [56, 86],
        [56, 86]
      ],
      false
    ],
    [
      'partners one well above the other',
      [
        [56, 86],
        [56, 200]
      ],
      true
    ],
    [
      'a bracket over someone',
      [
        [56, 40],
        [56, 10],
        [400, 10],
        [400, 40]
      ],
      true
    ],
    [
      'partners not level, nearly touching',
      [
        [112, 40],
        [124, 40],
        [124, 90],
        [136, 90]
      ],
      false
    ]
  ] as const)('[union-marks] %s', (_, points, hasRoom) => {
    expect(hasRoomForWords(points.map(([x, y]) => ({ x, y })))).toBe(hasRoom)
  })
})

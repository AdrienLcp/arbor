import { describe, expect, it } from 'vitest'

import { wheelZoomFactor, zoomedAround } from './wheel-zoom'

const turned = (
  deltaY: number,
  { ctrlKey = false, deltaMode = 0 } = {}
): number => wheelZoomFactor({ ctrlKey, deltaMode, deltaY })

describe('wheelZoomFactor', () => {
  it('[wheel-zoom] zooms by about a tenth per notch, and back to where it was', () => {
    expect(turned(-100)).toBeCloseTo(1.105, 3)
    expect(turned(-100) * turned(100)).toBeCloseTo(1)
  })

  it('[wheel-zoom] reads a notch counted in lines like one counted in pixels', () => {
    expect(turned(-3, { deltaMode: 1 })).toBeCloseTo(turned(-100))
  })

  it('[wheel-zoom] holds back a free-spinning wheel, and follows a pinch', () => {
    expect(turned(-2000)).toBe(turned(-120))
    expect(turned(-4, { ctrlKey: true })).toBeCloseTo(turned(-40))
  })
})

describe('zoomedAround', () => {
  it('[wheel-zoom] keeps what lies under the pointer under it', () => {
    const point = { x: 300, y: 200 }
    const position = { x: 100, y: -50 }
    const moved = zoomedAround({ from: 0.5, point, position, to: 0.8 })

    expect((point.x - moved.x) / 0.8).toBeCloseTo((300 - 100) / 0.5)
    expect((point.y - moved.y) / 0.8).toBeCloseTo((200 + 50) / 0.5)
  })
})

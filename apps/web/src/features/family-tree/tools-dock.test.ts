import { describe, expect, it } from 'vitest'

import { alongEdge, pullingEdge } from './tools-dock'

const size = { height: 700, width: 1300 }

describe('[tools-dock] the bar of tools', () => {
  it('[tools-dock] goes to the edge nearest the hand', () => {
    const pulledFromRight = (x: number, y: number) =>
      pullingEdge({ current: 'right', point: { x, y }, size })
    expect(pulledFromRight(1250, 300)).toBe('right')
    expect(pulledFromRight(600, 40)).toBe('top')
    expect(pulledFromRight(600, 660)).toBe('bottom')
    expect(pulledFromRight(30, 300)).toBe('left')
  })

  it('[tools-dock] keeps its edge until another is clearly nearer', () => {
    const point = { x: 1200, y: 90 }
    expect(pullingEdge({ current: 'right', point, size })).toBe('right')
    expect(pullingEdge({ current: 'top', point, size })).toBe('top')
  })

  it('[tools-dock] never stands past an end of its edge', () => {
    const at = (start: number) =>
      alongEdge({ edgeLength: 700, length: 300, start })
    expect(at(-50)).toBe(0)
    expect(at(200)).toBe(0.5)
    expect(at(690)).toBe(1)
    expect(alongEdge({ edgeLength: 200, length: 300, start: 20 })).toBe(1)
  })
})

import { parseColor } from 'react-aria-components'
import { afterEach, expect, it, vi } from 'vitest'

import { harmoniousColor } from './harmonious-color'

afterEach(() => {
  vi.restoreAllMocks()
})

const drawHues = (...hues: number[]) => {
  const random = vi.spyOn(Math, 'random')
  for (const hue of hues) random.mockReturnValueOnce((hue + 0.5) / 360)
}

const RED = parseColor('#ff0000')

it('[harmonious-color] keeps the drawn hue furthest from the colours worn, red being as near from both ends of the circle', () => {
  drawHues(10, 350, 200, 40)

  expect(harmoniousColor([RED]).getChannelValue('hue')).toBe(200)
})

it('[harmonious-color] stays as deep and as bright as the album at every hue', () => {
  for (let hue = 0; hue < 360; hue += 1) {
    drawHues(hue, hue, hue, hue)
    const color = harmoniousColor([RED])

    expect(color.getChannelValue('hue')).toBe(hue)
    expect(color.getChannelValue('saturation')).toBeGreaterThanOrEqual(60)
    expect(color.getChannelValue('saturation')).toBeLessThanOrEqual(92)
    expect(color.getChannelValue('brightness')).toBeGreaterThanOrEqual(44)
    expect(color.getChannelValue('brightness')).toBeLessThanOrEqual(93)
  }
})

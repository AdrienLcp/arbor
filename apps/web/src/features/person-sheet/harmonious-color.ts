import { type Color, parseColor } from 'react-aria-components'

import { INKS } from '@arbor/protocol/ink'

import { hexOfInk } from '@/presentation/components/ink-hex'

const HUE_TURN = 360

/** Hues drawn before the one furthest from the worn colours is kept: more would always land in the same gap, fewer would often land beside a colour already worn. */
const HUE_DRAWS = 4

const hsbOf = (color: Color) => {
  const hsb = color.toFormat('hsb')
  return {
    brightness: hsb.getChannelValue('brightness'),
    hue: hsb.getChannelValue('hue'),
    saturation: hsb.getChannelValue('saturation')
  }
}

const ALBUM = INKS.map((ink) => hsbOf(parseColor(hexOfInk(ink))))

/** How far round the circle `to` stands after `from`. */
const turnFrom = (from: number, to: number) => (to - from + HUE_TURN) % HUE_TURN

const hueDistance = (one: number, other: number) =>
  Math.min(turnFrom(one, other), turnFrom(other, one))

/** The colour the album would print at this hue: as deep and as bright as its two nearest inks, each in proportion. */
const albumColorAt = (hue: number): Color => {
  const before = ALBUM.reduce((nearest, ink) =>
    turnFrom(ink.hue, hue) < turnFrom(nearest.hue, hue) ? ink : nearest
  )
  const after = ALBUM.reduce((nearest, ink) =>
    turnFrom(hue, ink.hue) < turnFrom(hue, nearest.hue) ? ink : nearest
  )
  const toBefore = turnFrom(before.hue, hue)
  const gap = toBefore + turnFrom(hue, after.hue)
  const share = gap === 0 ? 0 : toBefore / gap
  const between = (from: number, to: number) =>
    Math.round(from + (to - from) * share)
  const saturation = between(before.saturation, after.saturation)
  const brightness = between(before.brightness, after.brightness)
  return parseColor(`hsb(${hue}, ${saturation}%, ${brightness}%)`)
}

/** A colour drawn at random that goes with the album's inks and stands apart from those already worn. */
export const harmoniousColor = (worn: readonly Color[]): Color => {
  const wornHues = worn.map((color) => hsbOf(color).hue)
  const distanceToWorn = (hue: number) =>
    Math.min(...wornHues.map((wornHue) => hueDistance(hue, wornHue)))
  const hues = Array.from({ length: HUE_DRAWS }, () =>
    Math.floor(Math.random() * HUE_TURN)
  )
  return albumColorAt(
    hues.reduce((furthest, hue) =>
      distanceToWorn(hue) > distanceToWorn(furthest) ? hue : furthest
    )
  )
}

import type { Ink } from '@arbor/protocol/ink'

import { hexOfInk } from '@/presentation/components/ink-hex'

/**
 * The light palette of DESIGN.md in sRGB, for the printed sheet: a PDF reads
 * no `oklch()`, and the sheet is light whatever the screen theme. Each value
 * is the `_tokens.sass` light value converted; change both together.
 */
export const PRINT_PALETTE = {
  ghost: '#75828f',
  ghostSoft: '#c3ccd3',
  ink: '#161f30',
  inkSoft: '#444d5e',
  line: '#293345',
  matte: '#707274',
  paper: '#ffffff',
  paper2: '#e4ecf0',
  sticker: '#fefdfc',
  stickerEdge: '#d3d8dc'
} as const

const DOTS_ON_PALE_INKS: ReadonlyMap<Ink, string> = new Map([
  ['ochre', '#331f05'],
  ['orange', '#321707']
])

/** A sticker colour on paper: its fill, and the halftone dots printed on it. */
export const printInk = (ink: Ink): { fill: string; on: string } => ({
  fill: hexOfInk(ink),
  on: DOTS_ON_PALE_INKS.get(ink) ?? '#fdfbf9'
})

const channelsOf = (hex: string): number[] =>
  [1, 3, 5].map((start) => Number.parseInt(hex.slice(start, start + 2), 16))

/** `from` mixed with `share` of `to`, in sRGB: the dulled art of a deceased person's sticker. */
export const mixColors = (from: string, to: string, share: number): string => {
  const target = channelsOf(to)
  return `#${channelsOf(from)
    .map((channel, index) =>
      Math.round(channel + ((target[index] ?? channel) - channel) * share)
        .toString(16)
        .padStart(2, '0')
    )
    .join('')}`
}

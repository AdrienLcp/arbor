import type { Ink } from '@arbor/protocol/ink'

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

/** Each sticker colour on paper: its fill, and the text on it. */
export const PRINT_INKS: Record<Ink, { fill: string; on: string }> = {
  blue: { fill: '#2855ad', on: '#fdfbf9' },
  brown: { fill: '#7a4b30', on: '#fdfbf9' },
  green: { fill: '#0b7252', on: '#fdfbf9' },
  magenta: { fill: '#972767', on: '#fdfbf9' },
  ochre: { fill: '#eab444', on: '#331f05' },
  orange: { fill: '#ec7c27', on: '#321707' },
  vermilion: { fill: '#c12b11', on: '#fdfbf9' },
  violet: { fill: '#6a3aa0', on: '#fdfbf9' }
}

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

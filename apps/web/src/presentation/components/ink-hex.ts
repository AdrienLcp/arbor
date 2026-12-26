import {
  INKS,
  type Ink,
  inkSchema,
  type NamedInk,
  type PickedInk
} from '@arbor/protocol/ink'

/** The album's inks in sRGB, for what reads no `oklch()`: a PDF, the colour picker. Each is the `_tokens.sass` light value converted; change both together. */
const NAMED_INK_HEX: Record<NamedInk, PickedInk> = {
  blue: '#2855ad',
  brown: '#7a4b30',
  green: '#0b7252',
  magenta: '#972767',
  ochre: '#eab444',
  orange: '#ec7c27',
  vermilion: '#c12b11',
  violet: '#6a3aa0'
}

const HEX_OF_INK: ReadonlyMap<Ink, PickedInk> = new Map(
  INKS.map((ink) => [ink, NAMED_INK_HEX[ink]])
)

export const hexOfInk = (ink: Ink): string => HEX_OF_INK.get(ink) ?? ink

/** The ink a picked colour is recorded as: the album's own when it is one of them, which then follows the theme like the others. */
export const inkOfHex = (hex: string): Ink | null => {
  const lowercase = hex.toLowerCase()
  const named = INKS.find((ink) => NAMED_INK_HEX[ink] === lowercase)
  return named ?? inkSchema.safeParse(lowercase).data ?? null
}

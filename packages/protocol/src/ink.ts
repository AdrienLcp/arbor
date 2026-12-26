import { z } from 'zod'

/** The colours a branch is given by itself, in the order the branches of a family are given them. */
export const INKS = [
  'ochre',
  'vermilion',
  'green',
  'blue',
  'magenta',
  'brown',
  'orange',
  'violet'
] as const
const namedInkSchema = z.enum(INKS)
export type NamedInk = z.infer<typeof namedInkSchema>

const pickedInkSchema = z.templateLiteral([
  '#',
  z.string().regex(/^[0-9a-f]{6}$/)
])
/** Any colour picked by hand, as lowercase sRGB: `#7a3cff`. */
export type PickedInk = z.infer<typeof pickedInkSchema>

/** The colour of a person's sticker: one of the album's, or any picked by hand. */
export const inkSchema = z.union([namedInkSchema, pickedInkSchema])
export type Ink = z.infer<typeof inkSchema>

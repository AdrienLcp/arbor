import { z } from 'zod'

/** The colours a person's sticker may take, in the order the branches of a family are given them. */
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
export const inkSchema = z.enum(INKS)
export type Ink = z.infer<typeof inkSchema>

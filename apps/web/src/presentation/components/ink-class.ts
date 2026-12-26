import { INKS, type Ink } from '@arbor/protocol/ink'

/** The class that paints a sticker in an ink: `.g1`–`.g8`, the first five shared with the generation bands. */
export const inkClass = (ink: Ink): string => `g${INKS.indexOf(ink) + 1}`

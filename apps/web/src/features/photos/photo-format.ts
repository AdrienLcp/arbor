import { type PhotoCrop, WHOLE_PHOTO } from './photo-resize'

/** The shapes a photo can be cut to, each its width over its height; `free` follows the finger. */
const PHOTO_FORMAT_RATIOS = {
  free: undefined,
  landscape: 4 / 3,
  portrait: 3 / 4,
  square: 1
} as const

export type PhotoFormat = keyof typeof PHOTO_FORMAT_RATIOS

/** The formats in the order they are offered. */
export const PHOTO_FORMATS = [
  'free',
  'square',
  'portrait',
  'landscape'
] as const satisfies readonly PhotoFormat[]

export const ratioOfFormat = (format: PhotoFormat): number | undefined =>
  PHOTO_FORMAT_RATIOS[format]

/** The largest crop of a format a picture holds, centred; the whole picture when the format is free. */
export const cropToFormat = (
  format: PhotoFormat,
  image: { height: number; width: number }
): PhotoCrop => {
  const ratio = ratioOfFormat(format)
  if (ratio === undefined) return WHOLE_PHOTO

  const widthShare = (ratio * image.height) / image.width
  const width = Math.min(1, widthShare)
  const height = Math.min(1, 1 / widthShare)
  return { height, width, x: (1 - width) / 2, y: (1 - height) / 2 }
}

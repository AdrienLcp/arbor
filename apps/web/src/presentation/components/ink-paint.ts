import {
  INKS,
  type Ink,
  type NamedInk,
  type PickedInk
} from '@arbor/protocol/ink'

export const isNamedInk = (ink: Ink): ink is NamedInk =>
  INKS.some((named) => named === ink)

/** Stands for the colour being tried: whoever wears it is painted by `paintTriedInk`. */
export const TRIED_INK: PickedInk = '#010203'

let triedInkSheet: CSSStyleSheet | null = null

/** Paints everyone wearing `TRIED_INK`, in a rule of their own: a large tree follows the picker without being drawn again, nor every style on the page worked out again as a property on the root would. */
export const paintTriedInk = (ink: PickedInk) => {
  if (triedInkSheet === null) {
    triedInkSheet = new CSSStyleSheet()
    document.adoptedStyleSheets.push(triedInkSheet)
  }
  triedInkSheet.replaceSync(`.tried-ink { --picked-ink: ${ink} }`)
}

/** What paints a sticker in an ink: `.g1`–`.g8` for the album's, the first five shared with the generation bands, `.picked-ink` for one picked by hand. */
export const inkPaint = (
  ink: Ink
): { className: string; style?: React.CSSProperties } => {
  if (isNamedInk(ink)) return { className: `g${INKS.indexOf(ink) + 1}` }
  if (ink === TRIED_INK) return { className: 'picked-ink tried-ink' }
  return { className: 'picked-ink', style: { '--picked-ink': ink } }
}

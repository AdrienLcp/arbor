import { classNames } from '@adrienlcp/react'
import type React from 'react'

import type { Ink } from '@arbor/protocol/ink'

import { inkClass } from './ink-class'

import './mini-sticker.sass'

type MiniStickerProps = {
  /** The colour of their branch, or the one chosen for them. */
  ink: Ink
  /** A deceased person's sticker is matte, its art dulled (The Matte Means Gone Rule). */
  isDeceased: boolean
  /** The initials drawn on the art. */
  monogram: string
  /** A picture laid over the monogram: the person's portrait, when they have one. */
  portrait?: React.ReactNode
}

/** A person's sticker at list size, beside their name. Decorative: the name next to it is what is read. */
export const MiniSticker: React.FC<MiniStickerProps> = ({
  ink,
  isDeceased,
  monogram,
  portrait
}) => (
  <span
    aria-hidden='true'
    className={classNames(
      'mini-sticker',
      inkClass(ink),
      isDeceased && 'deceased'
    )}
  >
    <span className='mini-sticker-art'>
      {monogram}
      {portrait}
    </span>
  </span>
)

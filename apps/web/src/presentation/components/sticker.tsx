import { classNames } from '@adrienlcp/react'
import type React from 'react'

import type { Ink } from '@arbor/protocol/ink'

import { WarningIcon } from './icons'
import { inkPaint } from './ink-paint'

import './slot.sass'

type StickerProps = {
  /** The words of the amber tag stuck on the top-right corner when one of the person's dates looks wrong; left out when none does. */
  checkTag?: string
  className?: string
  givenNames: string
  /** The colour of their branch, or the one chosen for them. */
  ink: Ink
  /** A deceased person's sticker is matte, its art dulled, a rule over its caption (The Matte Means Gone Rule). */
  isDeceased?: boolean
  /** The person whose sheet is open: a bookmark ribbon stands above the sticker. */
  isOpen?: boolean
  /** The years printed under the name: "1932 – † 2019"; left out when none is known. */
  lifeYears?: string
  /** The initials drawn on the art. */
  monogram: string
  /** A picture laid over the monogram: the person's portrait, when they have one. */
  portrait?: React.ReactNode
  /** Hands the slot its size, `--slot-width` and `--slot-height`. */
  style?: React.CSSProperties
  surname: string
}

/**
 * A person pressed into their slot: the album's sticker, at full size. Phrasing content only, so a button may hold it.
 * Its words are spaced in the markup, where the layout drops the spaces: a name read from the content must not run "MarieMorel1932".
 */
export const Sticker: React.FC<StickerProps> = ({
  checkTag,
  className,
  givenNames,
  ink,
  isDeceased = false,
  isOpen = false,
  lifeYears,
  monogram,
  portrait,
  style,
  surname
}) => {
  const paint = inkPaint(ink)
  return (
    <span
      className={classNames(
        'slot',
        paint.className,
        isOpen && 'open',
        className
      )}
      style={{ ...paint.style, ...style }}
    >
      <span className='slot-bed'>
        <span className={classNames('sticker', isDeceased && 'deceased')}>
          <span aria-hidden='true' className='sticker-art'>
            {monogram}
            {portrait}
          </span>{' '}
          <span className='sticker-caption'>
            <span className='sticker-given-names'>{givenNames}</span>{' '}
            <span className='sticker-surname'>{surname}</span>
            {lifeYears ? (
              <>
                {' '}
                <span className='sticker-years'>{lifeYears}</span>
              </>
            ) : null}
          </span>
        </span>
        {checkTag ? (
          <>
            {' '}
            <span className='verify-tag'>
              <WarningIcon aria-hidden='true' className='verify-tag-icon' />
              {checkTag}
            </span>
          </>
        ) : null}
      </span>
    </span>
  )
}

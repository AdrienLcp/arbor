import type React from 'react'

import type { Ink } from '@arbor/protocol/ink'

import { CARD_HEIGHT, CARD_WIDTH } from '@arbor/core/tree-layout/tree-metrics'

import type { PersonFace } from '@/features/family-tree/person-face'

import { mixColors, PRINT_PALETTE, printInk } from './print-palette'
import { fittedSize } from './print-text'
import { PRINT_VOICES } from './print-voices'
import { STICKER_ART, STICKER_PADDING } from './sticker-art'

/** The sticker's insides, in screen pixels as the layout counts them; the sheet scales them all at once. */
const PADDING = STICKER_PADDING
const ART_HEIGHT = STICKER_ART.height
const CAPTION_WIDTH = CARD_WIDTH - 2 * PADDING - 2
const CENTRE = CARD_WIDTH / 2
/** A deceased person's art, dulled toward grey (The Matte Means Gone Rule). */
const MATTE_SHARE = 0.58
/** The ink across the top of a sticker without art, as on screen. */
const EDGE_HEIGHT = 5

type LineSize = { size: number; smallest: number }
type Caption = {
  /** From the caption's top: three lines spread out, four drawn closer so the place fits. */
  baselines: { four: readonly number[]; three: readonly number[] }
  given: LineSize
  place: LineSize
  surname: LineSize
  years: LineSize
}

/** Under a photo. */
const CAPTION_UNDER_ART: Caption = {
  baselines: { four: [23, 38, 54, 70], three: [27, 43, 62] },
  given: { size: 15, smallest: 10 },
  place: { size: 10.5, smallest: 7 },
  surname: { size: 11.5, smallest: 8 },
  years: { size: 13, smallest: 8.5 }
}
/** Alone on the sticker: as large as its width allows, to be read from a sheet on the wall. */
const CAPTION_ALONE: Caption = {
  baselines: { four: [21, 38, 57, 73], three: [25, 46, 69] },
  given: { size: 22, smallest: 10 },
  place: { size: 12, smallest: 7 },
  surname: { size: 17, smallest: 8 },
  years: { size: 18, smallest: 8.5 }
}

/** The halftone pattern of an ink's art, declared once per sheet. */
export const halftoneId = (prefix: string, ink: Ink): string =>
  `${prefix}-dots-${ink.replace('#', '')}`

/** The halftone dots printed on a living person's sticker art, one pattern per ink. */
export const Halftone: React.FC<{ ink: Ink; prefix: string }> = ({
  ink,
  prefix
}) => (
  <pattern
    height='5'
    id={halftoneId(prefix, ink)}
    patternUnits='userSpaceOnUse'
    width='5'
  >
    <circle
      cx='2.5'
      cy='2.5'
      fill={printInk(ink).on}
      fillOpacity='0.22'
      r='0.9'
    />
  </pattern>
)

type Spot = { x: number; y: number }

type CentredLine = {
  fill: string
  /** The size the line is printed at when it fits. */
  size: number
  smallest: number
  text: string
  tracking?: number
  voice: keyof typeof PRINT_VOICES
  y: number
}

const CaptionLine: React.FC<CentredLine & { x: number }> = ({
  fill,
  size,
  smallest,
  text,
  tracking = 0,
  voice,
  x,
  y
}) => (
  <text
    fill={fill}
    fontFamily={PRINT_VOICES[voice].family}
    fontSize={fittedSize({
      size,
      smallest,
      text,
      tracking,
      voice,
      width: CAPTION_WIDTH
    })}
    letterSpacing={tracking === 0 ? undefined : tracking}
    textAnchor='middle'
    x={x + CENTRE}
    y={y}
  >
    {text}
  </text>
)

/** A person's sticker on paper: flat, with their photo when photos are printed, and caption; matte with a rule when they have died. */
export const PrintSticker: React.FC<
  Spot & {
    /** The height the layout gave the card: lower when no sticker carries art. */
    cardHeight: number
    face: PersonFace
    hasDates: boolean
    /** Prefix of the sheet's pattern ids. */
    idPrefix: string
    /** Drawn a second time elsewhere in the tree: its edge is dashed. */
    isRepeated: boolean
    /** Where they were born and died, empty to print none. */
    place: string
    /** Their photo as a data URL cropped to the art, `null` when they have none. */
    portrait: string | null
  }
> = ({
  cardHeight,
  face,
  hasDates,
  idPrefix,
  isRepeated,
  place,
  portrait,
  x,
  y
}) => {
  const hasArt = cardHeight === CARD_HEIGHT
  const caption = hasArt ? CAPTION_UNDER_ART : CAPTION_ALONE
  const inks = printInk(face.ink)
  const art = face.isDeceased
    ? mixColors(inks.fill, PRINT_PALETTE.matte, MATTE_SHARE)
    : inks.fill
  const years = hasDates ? face.years : ''
  const baselines =
    years !== '' && place !== ''
      ? caption.baselines.four
      : caption.baselines.three
  const [givenY = 0, surnameY = 0, yearsY = 0, placeY] = baselines
  const captionTop = y + (hasArt ? PADDING + ART_HEIGHT : EDGE_HEIGHT)
  const artClipId = `${idPrefix}-art-${Math.round(x)}-${Math.round(y)}`

  return (
    <g>
      <rect
        fill={PRINT_PALETTE.sticker}
        height={cardHeight}
        rx='7'
        stroke={isRepeated ? PRINT_PALETTE.ghost : PRINT_PALETTE.stickerEdge}
        strokeDasharray={isRepeated ? '5 4' : undefined}
        strokeWidth={isRepeated ? 1.5 : 1}
        width={CARD_WIDTH}
        x={x}
        y={y}
      />
      {hasArt ? (
        <>
          <rect
            fill={art}
            height={ART_HEIGHT}
            rx='4'
            width={CARD_WIDTH - 2 * PADDING}
            x={x + PADDING}
            y={y + PADDING}
          />
          {portrait === null ? (
            face.isDeceased ? null : (
              <rect
                fill={`url(#${halftoneId(idPrefix, face.ink)})`}
                height={ART_HEIGHT}
                rx='4'
                width={CARD_WIDTH - 2 * PADDING}
                x={x + PADDING}
                y={y + PADDING}
              />
            )
          ) : (
            <>
              <clipPath id={artClipId}>
                <rect
                  height={ART_HEIGHT}
                  rx='4'
                  width={STICKER_ART.width}
                  x={x + PADDING}
                  y={y + PADDING}
                />
              </clipPath>
              <image
                clipPath={`url(#${artClipId})`}
                height={ART_HEIGHT}
                href={portrait}
                width={STICKER_ART.width}
                x={x + PADDING}
                y={y + PADDING}
              />
              {face.isDeceased ? (
                <rect
                  fill={PRINT_PALETTE.matte}
                  fillOpacity={MATTE_SHARE}
                  height={ART_HEIGHT}
                  rx='4'
                  width={STICKER_ART.width}
                  x={x + PADDING}
                  y={y + PADDING}
                />
              ) : null}
            </>
          )}
          {face.isDeceased ? (
            <path
              d={`M${x + 16} ${y + 80}H${x + CARD_WIDTH - 16}`}
              stroke={PRINT_PALETTE.ink}
              strokeWidth='1'
            />
          ) : null}
        </>
      ) : (
        <path
          d={`M${x} ${y + 7}a7 7 0 0 1 7 -7h${CARD_WIDTH - 14}a7 7 0 0 1 7 7z`}
          fill={art}
        />
      )}
      <CaptionLine
        fill={PRINT_PALETTE.ink}
        {...caption.given}
        text={face.givenNames}
        voice='name'
        x={x}
        y={captionTop + givenY}
      />
      <CaptionLine
        fill={PRINT_PALETTE.inkSoft}
        {...caption.surname}
        text={face.surname.toLocaleUpperCase()}
        tracking={0.9}
        voice='label'
        x={x}
        y={captionTop + surnameY}
      />
      {years === '' ? null : (
        <CaptionLine
          fill={PRINT_PALETTE.ink}
          {...caption.years}
          text={years}
          voice='label'
          x={x}
          y={captionTop + yearsY}
        />
      )}
      {place === '' ? null : (
        <CaptionLine
          fill={PRINT_PALETTE.inkSoft}
          {...caption.place}
          text={place}
          voice='text'
          x={x}
          y={captionTop + (years === '' ? yearsY : (placeY ?? yearsY))}
        />
      )}
    </g>
  )
}

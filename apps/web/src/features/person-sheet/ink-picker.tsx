import type React from 'react'
import { useState } from 'react'
import {
  type Color,
  ColorArea,
  ColorPicker,
  ColorSlider,
  ColorSwatch,
  ColorSwatchPicker,
  ColorSwatchPickerItem,
  ColorThumb,
  parseColor,
  SliderTrack
} from 'react-aria-components'

import { INKS, type Ink } from '@arbor/protocol/ink'
import type { Person } from '@arbor/protocol/person'

import { useOpenFamily } from '@/features/family-pages/family-loader'
import { inksOf } from '@/features/family-pages/family-people'
import { Button } from '@/presentation/components/button'
import { AutomaticIcon, DrawIcon } from '@/presentation/components/icons'
import { hexOfInk, inkOfHex } from '@/presentation/components/ink-hex'
import { useTranslate } from '@/presentation/i18n/i18n-context'

import { harmoniousColor } from './harmonious-color'

import './ink-picker.sass'

const [FIRST_INK] = INKS

const colorOf = (ink: Ink): Color => parseColor(hexOfInk(ink)).toFormat('hsb')

type InkPickerProps = {
  /** `null` leaves the colour to their branch. */
  onChange: (ink: Ink | null) => void
  onDone: () => void
  person: Person
}

/** Any colour for a person's sticker, those the family wears already within reach, or back to their branch's. */
export const InkPicker: React.FC<InkPickerProps> = ({
  onChange,
  onDone,
  person
}) => {
  const translate = useTranslate()
  const { family: response } = useOpenFamily()
  const { family } = response
  const inksInTree = new Set(inksOf(family).values())
  const automaticInk =
    inksOf({
      ...family,
      persons: family.persons.map((someone) =>
        someone.id === person.id ? { ...someone, ink: null } : someone
      )
    }).get(person.id) ?? FIRST_INK
  // Kept whole beside the ink: a black or a white one, as hex, has forgotten the hue the slider stands on.
  const [color, setColor] = useState(() => colorOf(person.ink ?? automaticInk))
  const [isAutomatic, setIsAutomatic] = useState(person.ink === null)

  const pick = (picked: Color) => {
    setColor(picked.toFormat('hsb'))
    const ink = inkOfHex(picked.toString('hex'))
    if (ink === null) return
    setIsAutomatic(false)
    onChange(ink)
  }

  return (
    <div className='ink-picker'>
      <ColorPicker onChange={pick} value={color}>
        <ColorArea
          aria-label={translate('sheet.ink.shade')}
          className='ink-picker-area'
          colorSpace='hsb'
          style={{
            '--area-hue': `hsl(${color.getChannelValue('hue')} 100% 50%)`,
            background: undefined
          }}
          xChannel='saturation'
          yChannel='brightness'
        >
          <ColorThumb className='ink-picker-thumb' />
        </ColorArea>
        <ColorSlider
          aria-label={translate('sheet.ink.hue')}
          channel='hue'
          colorSpace='hsb'
        >
          <SliderTrack className='ink-picker-hues'>
            <ColorThumb className='ink-picker-thumb' />
          </SliderTrack>
        </ColorSlider>
        <Button
          className='ink-picker-suggest'
          onPress={() =>
            pick(harmoniousColor([...[...inksInTree].map(colorOf), color]))
          }
          variant='ghost'
        >
          <DrawIcon aria-hidden='true' />
          {translate('sheet.ink.suggest')}
        </Button>
        <p className='ink-picker-label'>{translate('sheet.ink.inTree')}</p>
        <ColorSwatchPicker
          aria-label={translate('sheet.ink.inTree')}
          className='ink-picker-swatches'
        >
          {[...inksInTree].map((ink) => (
            <ColorSwatchPickerItem
              className='ink-picker-swatch'
              color={hexOfInk(ink)}
              key={ink}
            >
              <ColorSwatch className='ink-picker-swatch-colour' />
            </ColorSwatchPickerItem>
          ))}
        </ColorSwatchPicker>
      </ColorPicker>
      <p className='ink-picker-hint'>{translate('sheet.ink.hint')}</p>
      <div className='ink-picker-actions'>
        <Button
          isDisabled={isAutomatic}
          onPress={() => {
            setIsAutomatic(true)
            setColor(colorOf(automaticInk))
            onChange(null)
          }}
          variant='quiet'
        >
          <AutomaticIcon aria-hidden='true' />
          {translate('sheet.ink.automatic')}
        </Button>
        <Button className='ink-picker-done' onPress={onDone}>
          {translate('sheet.ink.done')}
        </Button>
      </div>
    </div>
  )
}

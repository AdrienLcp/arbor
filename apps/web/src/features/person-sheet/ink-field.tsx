import type React from 'react'
import {
  Label,
  RadioButton,
  RadioField,
  RadioGroup,
  Text
} from 'react-aria-components'

import { INKS, type Ink, inkSchema } from '@arbor/protocol/ink'
import type { Person } from '@arbor/protocol/person'

import { useOpenFamily } from '@/features/family-pages/family-loader'
import { inksOf } from '@/features/family-pages/family-people'
import { CheckIcon } from '@/presentation/components/icons'
import { inkClass } from '@/presentation/components/ink-class'
import { useTranslate } from '@/presentation/i18n/i18n-context'

import { inkWearers } from './ink-wearers'

import './ink-field.sass'

const AUTOMATIC = 'automatic'
const [FIRST_INK] = INKS

type InkFieldProps = {
  onChange: (ink: Ink | null) => void
  person: Person
  /** `null` leaves the colour to their branch. */
  value: Ink | null
}

/** The colour of a person's sticker: their branch's by itself, or one picked among the album's, each saying who in the tree already wears it. */
export const InkField: React.FC<InkFieldProps> = ({
  onChange,
  person,
  value
}) => {
  const translate = useTranslate()
  const { family: response } = useOpenFamily()
  const { family } = response
  const automaticInk =
    inksOf({
      ...family,
      persons: family.persons.map((someone) =>
        someone.id === person.id ? { ...someone, ink: null } : someone
      )
    }).get(person.id) ?? FIRST_INK
  const wearers = inkWearers(family.persons, inksOf(family))

  const choices = [
    {
      ink: automaticInk,
      name: translate('edit.person.ink.automatic'),
      value: AUTOMATIC,
      wearer: undefined
    },
    ...INKS.map((ink) => ({
      ink,
      name: translate(`edit.person.ink.inks.${ink}`),
      value: ink,
      wearer: wearers.get(ink)
    }))
  ]

  return (
    <RadioGroup
      className='ink-field'
      onChange={(chosen) => {
        const ink = inkSchema.safeParse(chosen)
        onChange(ink.success ? ink.data : null)
      }}
      orientation='horizontal'
      value={value ?? AUTOMATIC}
    >
      <Label className='ink-field-label'>
        {translate('edit.person.ink.label')}
      </Label>
      <div className='ink-field-choices'>
        {choices.map(({ ink, name, wearer, value: choice }) => (
          <RadioField key={choice} value={choice}>
            <RadioButton className={`ink-choice ${inkClass(ink)}`}>
              <span aria-hidden='true' className='ink-choice-swatch'>
                <CheckIcon className='ink-choice-check' />
              </span>
              <span className='ink-choice-name'>{name}</span>{' '}
              {wearer === undefined ? null : (
                <span className='ink-choice-wearer'>{wearer}</span>
              )}
            </RadioButton>
          </RadioField>
        ))}
      </div>
      <Text className='ink-field-hint' slot='description'>
        {translate('edit.person.ink.hint')}
      </Text>
    </RadioGroup>
  )
}

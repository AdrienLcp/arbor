import { composeClassName } from '@adrienlcp/react-aria'
import type React from 'react'
import {
  ComboBox,
  Input,
  Label,
  ListBox,
  Popover,
  Text
} from 'react-aria-components'

import { ComboBoxItem } from './combo-box'
import { useFilter } from './use-filter'

import './text-field.sass'

type SuggestingTextFieldProps = {
  className?: string
  /** A line under the field that says what to type, read with it by a screen reader. */
  description?: string
  label: string
  onChange: (value: string) => void
  /** Offered while they contain what is typed; anything else can still be written. */
  suggestions: readonly string[]
  value: string
}

/** A `TextField` that offers words already in use, and still takes a new one. */
export const SuggestingTextField: React.FC<SuggestingTextFieldProps> = ({
  className,
  description,
  label,
  onChange,
  suggestions,
  value
}) => {
  const { contains } = useFilter({ sensitivity: 'base' })
  const typed = value.trim()
  const matches =
    typed === ''
      ? []
      : suggestions.filter(
          (suggestion) => suggestion !== typed && contains(suggestion, typed)
        )

  const pick = (key: React.Key | null) => {
    if (key !== null) onChange(String(key))
  }

  return (
    <ComboBox
      allowsCustomValue
      className={composeClassName(className, 'text-field')}
      inputValue={value}
      items={matches.map((id) => ({ id }))}
      menuTrigger='input'
      onInputChange={onChange}
      onSelectionChange={pick}
      selectedKey={null}
    >
      <Label className='field-label'>{label}</Label>
      <Input className='field-input' />
      {description === undefined ? null : (
        <Text className='field-description' slot='description'>
          {description}
        </Text>
      )}
      <Popover className='combo-box-popover' offset={6}>
        <ListBox<{ id: string }> className='combo-box-list'>
          {({ id }) => <ComboBoxItem textValue={id}>{id}</ComboBoxItem>}
        </ListBox>
      </Popover>
    </ComboBox>
  )
}

import type React from 'react'
import { useId } from 'react'

import { Select } from '@/presentation/components/select'
import { useTranslate } from '@/presentation/i18n/i18n-context'

import { DatePointField } from './date-point-field'
import {
  DATE_QUALIFIERS,
  type DateDraft,
  type DateDraftProblem
} from './fuzzy-date-draft'

import './fuzzy-date-field.sass'

type FuzzyDateFieldProps = {
  /** What the date is of: "Date de naissance". */
  label: string
  onChange: (draft: DateDraft) => void
  /** Why the typed date cannot be kept yet, shown under the fields. */
  problem: DateDraftProblem | null
  value: DateDraft
}

/** A date as the family knows it: exact, about, before, after or between two, from a year alone to a full day. */
export const FuzzyDateField: React.FC<FuzzyDateFieldProps> = ({
  label,
  onChange,
  problem,
  value
}) => {
  const translate = useTranslate()
  const hintId = useId()
  const isSpan = value.qualifier === 'between'

  return (
    <fieldset aria-describedby={hintId} className='fuzzy-date-field'>
      <legend className='fuzzy-date-legend'>{label}</legend>
      <div className='fuzzy-date-row'>
        <Select
          label={translate('edit.date.certainty')}
          onChange={(qualifier) => onChange({ ...value, qualifier })}
          options={DATE_QUALIFIERS.map((qualifier) => ({
            label: translate(`edit.date.qualifier.${qualifier}`),
            value: qualifier
          }))}
          value={value.qualifier}
        />
        <DatePointField
          label={translate(isSpan ? 'edit.date.from' : 'edit.date.when')}
          onChange={(from) => onChange({ ...value, from })}
          value={value.from}
        />
      </div>
      <div
        className={isSpan ? 'fuzzy-date-end open' : 'fuzzy-date-end'}
        inert={!isSpan}
      >
        <DatePointField
          className='fuzzy-date-row-end'
          label={translate('edit.date.to')}
          onChange={(to) => onChange({ ...value, to })}
          value={value.to}
        />
      </div>
      <p className='fuzzy-date-hint' id={hintId}>
        {translate('edit.date.hint')}
      </p>
      {problem === null ? null : (
        <p className='fuzzy-date-problem' role='alert'>
          {translate(`edit.date.problem.${problem}`)}
        </p>
      )}
    </fieldset>
  )
}

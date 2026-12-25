import { CalendarDate, getLocalTimeZone, today } from '@internationalized/date'
import type React from 'react'
import { useId, useRef, useState } from 'react'
import {
  Calendar,
  CalendarCell,
  CalendarGrid,
  Dialog,
  DialogTrigger,
  Group,
  Input,
  Popover
} from 'react-aria-components'

import { Button } from '@/presentation/components/button'
import {
  CalendarIcon,
  ChevronIcon,
  PreviousIcon
} from '@/presentation/components/icons'
import { Select } from '@/presentation/components/select'
import { useLocale, useTranslate } from '@/presentation/i18n/i18n-context'

import { calendarStartOf, dayOfDraft } from './calendar-start'
import type { PointDraft } from './fuzzy-date-draft'
import { monthNames } from './month-names'

import './date-point-field.sass'

/** The oldest year the calendar lists; an older one is typed in the field. */
const OLDEST_LISTED_YEAR = 1700

const PARTS = ['day', 'month', 'year'] as const
type Part = (typeof PARTS)[number]
const DIGITS = { day: 2, month: 2, year: 4 } as const satisfies Record<
  Part,
  number
>

type DayPickerProps = {
  onPick: (day: CalendarDate) => void
  value: PointDraft
}

const DayPicker: React.FC<DayPickerProps> = ({ onPick, value }) => {
  const translate = useTranslate()
  const locale = useLocale()
  const now = today(getLocalTimeZone())
  const start = calendarStartOf(value, now)
  const [shown, setShown] = useState(
    new CalendarDate(start.year, start.month, start.day)
  )
  const newestYear = Math.max(now.year, shown.year)
  const oldestYear = Math.min(OLDEST_LISTED_YEAR, shown.year)
  const chosen = dayOfDraft(value)

  return (
    <Calendar
      className='day-picker'
      focusedValue={shown}
      onChange={onPick}
      onFocusChange={setShown}
      value={
        chosen === null
          ? null
          : new CalendarDate(chosen.year, chosen.month, chosen.day)
      }
    >
      <div className='day-picker-head'>
        <Button className='day-picker-turn' slot='previous' variant='quiet'>
          <PreviousIcon aria-hidden='true' />
        </Button>
        <Select
          className='day-picker-month'
          label={translate('edit.date.month')}
          onChange={(month) => setShown(shown.set({ month: Number(month) }))}
          options={monthNames(locale).map((label, index) => ({
            label,
            value: String(index + 1)
          }))}
          value={String(shown.month)}
        />
        <Select
          className='day-picker-year'
          label={translate('edit.date.year')}
          onChange={(year) => setShown(shown.set({ year: Number(year) }))}
          options={Array.from(
            { length: newestYear - oldestYear + 1 },
            (_, index) => {
              const year = String(newestYear - index)
              return { label: year, value: year }
            }
          )}
          value={String(shown.year)}
        />
        <Button className='day-picker-turn' slot='next' variant='quiet'>
          <ChevronIcon aria-hidden='true' />
        </Button>
      </div>
      <CalendarGrid className='day-picker-grid' weekdayStyle='short'>
        {(day) => <CalendarCell className='day-picker-day' date={day} />}
      </CalendarGrid>
    </Calendar>
  )
}

type DatePointFieldProps = {
  className?: string
  label: string
  onChange: (point: PointDraft) => void
  value: PointDraft
}

/**
 * One date in one field: typed as "12 / 03 / 1936" or picked in a calendar.
 * Not react-aria's `DatePicker`, which holds a whole day or nothing: here the
 * year alone, or the month and the year, is a date.
 */
export const DatePointField: React.FC<DatePointFieldProps> = ({
  className,
  label,
  onChange,
  value
}) => {
  const translate = useTranslate()
  const labelId = useId()
  const inputs = useRef<Partial<Record<Part, HTMLInputElement | null>>>({})

  const type = (part: Part, typed: string) => {
    const digits = typed.replaceAll(/\D/g, '')
    onChange({ ...value, [part]: digits })
    const next = PARTS[PARTS.indexOf(part) + 1]
    // A separator typed after a single digit moves on too: "2/3/1936".
    const isPartDone = digits !== '' && digits !== typed
    if (next !== undefined && (isPartDone || digits.length === DIGITS[part])) {
      inputs.current[next]?.select()
      inputs.current[next]?.focus()
    }
  }

  const goBack = (part: Part, event: React.KeyboardEvent<HTMLInputElement>) => {
    const previous = PARTS[PARTS.indexOf(part) - 1]
    if (
      event.key !== 'Backspace' ||
      value[part] !== '' ||
      previous === undefined
    )
      return
    event.preventDefault()
    inputs.current[previous]?.focus()
  }

  return (
    <Group
      aria-labelledby={labelId}
      className={
        className === undefined
          ? 'date-point-field'
          : `date-point-field ${className}`
      }
    >
      <span className='field-label' id={labelId}>
        {label}
      </span>
      <div className='date-point-frame'>
        {PARTS.map((part) => (
          <span className='date-point-part' key={part}>
            {part === 'day' ? null : <span aria-hidden='true'>/</span>}
            <Input
              aria-label={translate(`edit.date.${part}`)}
              autoComplete='off'
              className={`date-point-input ${part}`}
              inputMode='numeric'
              // One more than the digits, for the separator typed after them.
              maxLength={DIGITS[part] + (part === 'year' ? 0 : 1)}
              onChange={(event) => type(part, event.target.value)}
              onKeyDown={(event) => goBack(part, event)}
              placeholder={translate(`edit.date.placeholder.${part}`)}
              ref={(input) => {
                inputs.current[part] = input
              }}
              value={value[part]}
            />
          </span>
        ))}
        <DialogTrigger>
          <Button
            aria-label={translate('edit.date.calendar')}
            className='date-point-open'
            variant='quiet'
          >
            <CalendarIcon aria-hidden='true' />
          </Button>
          <Popover
            className='day-picker-popover'
            offset={6}
            placement='bottom end'
          >
            <Dialog aria-label={label} className='day-picker-dialog'>
              {({ close }) => (
                <DayPicker
                  onPick={({ day, month, year }) => {
                    onChange({
                      day: String(day),
                      month: String(month),
                      year: String(year)
                    })
                    close()
                  }}
                  value={value}
                />
              )}
            </Dialog>
          </Popover>
        </DialogTrigger>
      </div>
    </Group>
  )
}

import type { PointDraft } from './fuzzy-date-draft'
import { fuzzyDateOf } from './fuzzy-date-draft'

type Day = { day: number; month: number; year: number }

/** The whole day a draft says, `null` while it says less or something impossible. */
export const dayOfDraft = (point: PointDraft): Day | null => {
  const date = fuzzyDateOf({ from: point, qualifier: 'exact', to: point })
  if (
    date.status === 'failure' ||
    date.data === null ||
    date.data.qualifier === 'between' ||
    date.data.point.precision !== 'day'
  )
    return null
  const { day, month, year } = date.data.point
  return { day, month, year }
}

/** The day the calendar opens on: the one typed, or the first of what is typed of it, today when no year is. */
export const calendarStartOf = (point: PointDraft, today: Day): Day => {
  const whole = dayOfDraft(point)
  if (whole !== null) return whole
  const year = Number(point.year)
  if (year < 1) return today
  const month = Number(point.month)
  return { day: 1, month: month >= 1 && month <= 12 ? month : 1, year }
}

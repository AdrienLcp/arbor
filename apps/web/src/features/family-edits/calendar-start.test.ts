import { describe, expect, it } from 'vitest'

import { calendarStartOf, dayOfDraft } from './calendar-start'

const TODAY = { day: 7, month: 10, year: 2026 }

describe('calendar start', () => {
  it.each([
    [
      { day: '12', month: '03', year: '1936' },
      { day: 12, month: 3, year: 1936 }
    ],
    [
      { day: '', month: '3', year: '1936' },
      { day: 1, month: 3, year: 1936 }
    ],
    [
      { day: '31', month: '2', year: '1936' },
      { day: 1, month: 2, year: 1936 }
    ],
    [
      { day: '', month: '36', year: '1936' },
      { day: 1, month: 1, year: 1936 }
    ],
    [{ day: '12', month: '3', year: '' }, TODAY]
  ])('[calendar-start] opens on what %o says', (point, start) => {
    expect(calendarStartOf(point, TODAY)).toEqual(start)
  })

  it('[calendar-start] holds no day until it is whole', () => {
    expect(dayOfDraft({ day: '', month: '3', year: '1936' })).toBeNull()
    expect(dayOfDraft({ day: '', month: '', year: '' })).toBeNull()
  })
})

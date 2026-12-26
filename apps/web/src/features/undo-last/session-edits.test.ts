import { describe, expect, it } from 'vitest'

import { sessionEdits } from './session-edits'

const FAMILY = 'undo0fam1ym0re10'

describe('[history] this visit’s own changes', () => {
  it('[history] come back in turn, and a new change ends what could come again', () => {
    sessionEdits.noteDone(FAMILY, 4)
    sessionEdits.noteDone(FAMILY, 5)
    sessionEdits.noteUndone(FAMILY, 5, 6)
    expect(sessionEdits.read(FAMILY)).toEqual({ done: [4], undone: [6] })

    sessionEdits.noteRedone(FAMILY, 6, 7)
    expect(sessionEdits.read(FAMILY)).toEqual({ done: [4, 7], undone: [] })

    sessionEdits.noteUndone(FAMILY, 7, 8)
    sessionEdits.noteDone(FAMILY, 9)
    expect(sessionEdits.read(FAMILY)).toEqual({ done: [4, 9], undone: [] })
  })

  it('[history] forgets a change the family refuses to take back', () => {
    sessionEdits.forget(FAMILY, 9)
    expect(sessionEdits.read(FAMILY)).toEqual({ done: [4], undone: [] })
  })
})

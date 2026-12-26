import type { FamilyId } from '@arbor/protocol/access'

/** This visit's own changes, by revision: those to take back next, and those taken back that can come again, by the revision that took them back. */
export type SessionEdits = {
  done: readonly number[]
  undone: readonly number[]
}

const NOTHING: SessionEdits = { done: [], undone: [] }

const editsOf = new Map<FamilyId, SessionEdits>()
const listeners = new Set<() => void>()
/** Saves still on their way: taking back waits for them, or it would reach past the change just made. */
let saving: Promise<unknown> = Promise.resolve()

const write = (familyId: FamilyId, edits: SessionEdits) => {
  editsOf.set(familyId, edits)
  for (const listener of listeners) listener()
}

export const sessionEdits = {
  forget: (familyId: FamilyId, revision: number) => {
    const { done, undone } = sessionEdits.read(familyId)
    write(familyId, {
      done: done.filter((other) => other !== revision),
      undone: undone.filter((other) => other !== revision)
    })
  },
  /** A new change: what was taken back before it no longer comes again. */
  noteDone: (familyId: FamilyId, revision: number) =>
    write(familyId, {
      done: [...sessionEdits.read(familyId).done, revision],
      undone: []
    }),
  noteRedone: (familyId: FamilyId, revision: number, by: number) => {
    const { done, undone } = sessionEdits.read(familyId)
    write(familyId, {
      done: [...done, by],
      undone: undone.filter((other) => other !== revision)
    })
  },
  noteSaving: (save: Promise<unknown>) => {
    saving = Promise.allSettled([saving, save])
  },
  noteUndone: (familyId: FamilyId, revision: number, by: number) => {
    const { done, undone } = sessionEdits.read(familyId)
    write(familyId, {
      done: done.filter((other) => other !== revision),
      undone: [...undone, by]
    })
  },
  read: (familyId: FamilyId): SessionEdits => editsOf.get(familyId) ?? NOTHING,
  saved: () => saving,
  subscribe: (listener: () => void) => {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  }
}

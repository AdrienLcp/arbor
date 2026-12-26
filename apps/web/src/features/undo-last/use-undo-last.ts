import { startTransition, useRef, useState, useSyncExternalStore } from 'react'

import {
  HISTORY_REFUSALS,
  type HistoryRefusal
} from '@arbor/protocol/history-refusal'

import { rememberedAuthor } from '@/features/family-access/remembered-families'
import { useOpenFamily } from '@/features/family-pages/family-loader'
import { type ApiFailure, undoEntries } from '@/infrastructure/api/family-api'
import { useRefreshRouteData } from '@/infrastructure/router/navigation'

import { sessionEdits } from './session-edits'

/** What came of taking a change back, as the tree says it for a moment. */
export type UndoOutcome =
  | 'nothingToRedo'
  | 'nothingToUndo'
  | 'notSent'
  | 'redone'
  | 'refused'
  | 'undone'

/** How long the cards take to glide back, with room to spare. */
const GLIDING_MS = 400

const isRefusal = (failure: ApiFailure): failure is HistoryRefusal =>
  HISTORY_REFUSALS.some((refusal) => refusal === failure)

/**
 * Takes back this visit's last change, whatever it was, and brings it again,
 * one press at a time. Only the visitor's own changes since the page opened:
 * anyone else's, or older ones, are taken back from the history.
 */
export const useUndoLast = () => {
  const { familyId, key } = useOpenFamily()
  const refreshFamily = useRefreshRouteData()
  const edits = useSyncExternalStore(sessionEdits.subscribe, () =>
    sessionEdits.read(familyId)
  )
  const [outcome, setOutcome] = useState<{
    at: number
    said: UndoOutcome
  } | null>(null)
  const [isGliding, setIsGliding] = useState(false)
  const queue = useRef<Promise<void>>(Promise.resolve())

  const takeBack = async (way: 'redo' | 'undo'): Promise<UndoOutcome> => {
    await sessionEdits.saved()
    const { done, undone } = sessionEdits.read(familyId)
    const revision = (way === 'undo' ? done : undone).at(-1)
    if (revision === undefined)
      return way === 'undo' ? 'nothingToUndo' : 'nothingToRedo'

    const written = await undoEntries({
      familyId,
      input: { author: rememberedAuthor(familyId), revisions: [revision] },
      key
    })
    if (written.status === 'failure') {
      if (!isRefusal(written.error)) return 'notSent'
      sessionEdits.forget(familyId, revision)
      await refreshFamily()
      return 'refused'
    }
    setIsGliding(true)
    const by = written.data.revision
    if (way === 'undo') sessionEdits.noteUndone(familyId, revision, by)
    else sessionEdits.noteRedone(familyId, revision, by)
    await refreshFamily()
    setTimeout(() => setIsGliding(false), GLIDING_MS)
    return way === 'undo' ? 'undone' : 'redone'
  }

  const run = (way: 'redo' | 'undo') => {
    queue.current = queue.current.then(async () => {
      const said = await takeBack(way)
      startTransition(() =>
        setOutcome((last) => ({ at: (last?.at ?? 0) + 1, said }))
      )
    })
  }

  return {
    canRedo: edits.undone.length > 0,
    canUndo: edits.done.length > 0,
    forgetOutcome: () => setOutcome(null),
    /** Whether the cards are on their way back to where they stood. */
    isGliding,
    outcome,
    redo: () => run('redo'),
    undo: () => run('undo')
  }
}

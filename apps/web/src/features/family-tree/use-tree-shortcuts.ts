import { useEffect, useEffectEvent } from 'react'

import { type Shortcut, shortcutOf } from './tree-shortcut'

/** Answers the tree's shortcuts from anywhere on the page; one left out, or `undefined`, keeps the browser's own meaning. */
export const useTreeShortcuts = (
  answers: Partial<Record<Shortcut, (() => void) | undefined>>
) => {
  const answerKey = useEffectEvent((event: KeyboardEvent) => {
    const shortcut = shortcutOf(event)
    const answer = shortcut === null ? undefined : answers[shortcut]
    if (answer === undefined) return
    event.preventDefault()
    answer()
  })
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => answerKey(event)
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])
}

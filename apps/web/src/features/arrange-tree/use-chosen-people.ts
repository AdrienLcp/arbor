import { useState } from 'react'

import type { EntityId } from '@arbor/protocol/entity-id'

const NOBODY: ReadonlySet<EntityId> = new Set()

/** The people chosen to be moved together, and whether they are being chosen. Lost with the page: it only serves the next move. */
export const useChosenPeople = () => {
  const [chosenIds, setChosenIds] = useState(NOBODY)
  const [isChoosing, setIsChoosing] = useState(false)

  const choose = (personIds: ReadonlySet<EntityId>) => {
    setIsChoosing(true)
    setChosenIds(personIds)
  }

  return {
    choose,
    chosenIds,
    isChoosing,
    start: () => setIsChoosing(true),
    stop: () => {
      setIsChoosing(false)
      setChosenIds(NOBODY)
    },
    toggle: (personId: EntityId) =>
      choose(chosenIds.symmetricDifference(new Set([personId])))
  }
}

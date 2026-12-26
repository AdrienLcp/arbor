import { startTransition, useEffect, useEffectEvent, useState } from 'react'

import type { EntityId } from '@arbor/protocol/entity-id'
import type { Person, PersonPlace } from '@arbor/protocol/person'

import { familyStateOfSnapshot } from '@arbor/core/family/family-state-of-snapshot'
import {
  type Arrangement,
  arrangingOperation,
  tidyingOperation
} from '@arbor/core/tree-layout/arrangement'
import { makingRoomFor } from '@arbor/core/tree-layout/make-room'

import {
  type EditFailure,
  useFamilyEdit
} from '@/features/family-edits/use-family-edit'
import { useOpenFamily } from '@/features/family-pages/family-loader'

type Places = ReadonlyMap<EntityId, PersonPlace>

const NOBODY: Places = new Map()

/**
 * Moving people about the tree the whole family shares. A dropped person
 * stays where they were put while the change is saved, others can be moved
 * meanwhile, and a change that does not go through slides them back.
 */
export const useArranging = ({
  arrangement,
  onTidied,
  persons
}: {
  /** The tree as recorded; `null` while the tidy one shows. */
  arrangement: Arrangement | null
  onTidied: () => void
  persons: ReadonlyMap<EntityId, Person>
}) => {
  const { family: response } = useOpenFamily()
  const edit = useFamilyEdit()
  const [held, setHeld] = useState<Places>(NOBODY)
  const [unsaved, setUnsaved] = useState<Places>(NOBODY)
  const [isTidying, setIsTidying] = useState(false)

  const save = useEffectEvent((places: Places) => {
    if (arrangement === null) return
    const operation = arrangingOperation(arrangement, {
      moved: places,
      persons
    })
    if (operation === null) {
      setUnsaved(NOBODY)
      return
    }
    edit.save([operation], () =>
      setUnsaved(
        (current) =>
          new Map(
            [...current].filter(([id, place]) => places.get(id) !== place)
          )
      )
    )
  })
  const saveTidying = useEffectEvent(() => {
    const finish = () => {
      setIsTidying(false)
      onTidied()
    }
    const operation = tidyingOperation(familyStateOfSnapshot(response.family))
    if (operation === null) finish()
    else edit.save([operation], finish)
  })
  // One save at a time: whoever is dropped while one is on its way goes with the next, and tidying waits for them all, so undoing it brings back every move.
  const isFreeToSave = !edit.isPending && edit.failure === null
  useEffect(() => {
    if (!isFreeToSave) return
    if (unsaved.size > 0) save(unsaved)
    else if (isTidying) saveTidying()
  }, [isFreeToSave, isTidying, unsaved])

  const answerFailure = useEffectEvent((failure: EditFailure) => {
    // Someone else's change never contradicts a move: the family is reloaded, and the move goes again on top of it.
    if (failure.kind === 'family_moved') {
      edit.dismissFailure()
      return
    }
    setIsTidying(false)
    startTransition(() => setUnsaved(NOBODY))
  })
  useEffect(() => {
    if (edit.failure !== null) answerFailure(edit.failure)
  }, [edit.failure])

  /** Whoever stands in the way slides aside, already while the card is in the hand. */
  const withRoomMade = (personId: EntityId, place: PersonPlace): Places =>
    arrangement === null
      ? NOBODY
      : makingRoomFor(arrangement, { moved: unsaved, personId, place })

  return {
    drop: (personId: EntityId, place: PersonPlace) => {
      setHeld(NOBODY)
      setUnsaved(new Map([...unsaved, ...withRoomMade(personId, place)]))
    },
    failure: edit.failure?.kind === 'family_moved' ? null : edit.failure,
    hold: (personId: EntityId, place: PersonPlace) => {
      if (edit.failure !== null) edit.dismissFailure()
      setHeld(withRoomMade(personId, place))
    },
    isPending: edit.isPending || isTidying,
    moved: new Map([...unsaved, ...held]),
    /** Puts the whole family back on the tidy tree. */
    tidy: () => {
      edit.dismissFailure()
      setIsTidying(true)
    }
  }
}

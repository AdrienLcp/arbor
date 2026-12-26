import { createSafeContext } from '@adrienlcp/react'
import type React from 'react'
import { useRef, useState } from 'react'

import type { EntityId } from '@arbor/protocol/entity-id'
import type { FamilySnapshot } from '@arbor/protocol/family'
import type { Ink } from '@arbor/protocol/ink'

import {
  isNamedInk,
  paintTriedInk,
  TRIED_INK
} from '@/presentation/components/ink-paint'

import { useOpenFamily } from './family-loader'

/** The ink someone wears while a colour is tried on them, `null` leaving it to their branch. */
type WornInk = { ink: Ink | null; personId: EntityId }

type InkPreviewState = {
  /** The last colour tried since the preview began, `undefined` when none was. */
  lastTried: () => Ink | null | undefined
  stopTrying: () => void
  tryInk: (personId: EntityId, ink: Ink | null) => void
  worn: WornInk | null
}

export const [InkPreviewContext, useInkPreview] =
  createSafeContext<InkPreviewState>('InkPreviewProvider')

/** Lets the whole tree wear a colour while it is being picked, before the family records it. */
export const InkPreviewProvider: React.FC<{ children: React.ReactNode }> = ({
  children
}) => {
  const [worn, setWorn] = useState<WornInk | null>(null)
  const tried = useRef<Ink | null>(undefined)

  return (
    <InkPreviewContext
      value={{
        lastTried: () => tried.current,
        stopTrying: () => {
          tried.current = undefined
          setWorn(null)
        },
        tryInk: (personId, ink) => {
          tried.current = ink
          const isPicked = ink !== null && !isNamedInk(ink)
          if (isPicked) paintTriedInk(ink)
          const wornInk = isPicked ? TRIED_INK : ink
          setWorn((before) =>
            before?.personId === personId && before.ink === wornInk
              ? before
              : { ink: wornInk, personId }
          )
        },
        worn
      }}
    >
      {children}
    </InkPreviewContext>
  )
}

/** The open family, wearing the colour being tried. */
export const usePreviewedFamily = (): FamilySnapshot => {
  const { family: response } = useOpenFamily()
  const { worn } = useInkPreview()
  const { family } = response
  return worn === null
    ? family
    : {
        ...family,
        persons: family.persons.map((person) =>
          person.id === worn.personId ? { ...person, ink: worn.ink } : person
        )
      }
}

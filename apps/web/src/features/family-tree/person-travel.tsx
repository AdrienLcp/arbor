import type React from 'react'
import { createContext, use, ViewTransition } from 'react'

import type { EntityId } from '@arbor/protocol/entity-id'

/** Folds a person's open sheet away, their sticker back into the tree, before the address goes back to the tree; outside the tree page, none. */
export const SheetFoldContext = createContext<
  ((personId: EntityId) => void) | null
>(null)

/** The person whose sticker a computer's side sheet holds, given up by the tree for as long as it is open; none on a phone, where the tree turns to the person instead and the bottom sheet rises over it. */
export const LiftedPersonContext = createContext<EntityId | null>(null)

type PersonTravelProps = {
  children: React.ReactNode
  /** Keeps still between its places in a large tree: the browser would photograph every sticker one by one, seconds long. */
  isStill?: boolean
  /** Draws the sheet's own sticker, which holds the name only while the tree has lifted it. */
  isSheet?: boolean
  personId: EntityId
}

/** A person's sticker travels under their name: between its places in the tree, and from the tree into their open side sheet and back. */
export const PersonTravel: React.FC<PersonTravelProps> = ({
  children,
  isSheet = false,
  isStill = false,
  personId
}) => {
  const isLifted = use(LiftedPersonContext) === personId

  return isLifted !== isSheet ? (
    children
  ) : (
    <ViewTransition
      default={isSheet || isStill ? 'none' : 'auto'}
      name={`person-${personId}`}
      share='person-lift'
    >
      {children}
    </ViewTransition>
  )
}

import type { EntityId } from '@arbor/protocol/entity-id'

/** Past this many people, moving each sticker on its own costs the browser more than the change itself: the drawing fades as one. */
const MOST_TRAVELLING_PEOPLE = 60

/** Whether the tree is too large for each sticker to travel. */
export const isLargeTree = (persons: ReadonlyMap<EntityId, unknown>): boolean =>
  persons.size > MOST_TRAVELLING_PEOPLE

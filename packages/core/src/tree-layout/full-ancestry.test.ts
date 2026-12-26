import { describe, expect, it } from 'vitest'

import type { EntityId } from '@arbor/protocol/entity-id'
import type { Operation } from '@arbor/protocol/operation'
import { personSchema } from '@arbor/protocol/person'

import { replayOperations } from '../family/replay-operations'
import { layoutDefects } from './layout-defects'
import { layoutWholeFamily } from './layout-whole-family'

const LINE_GENERATIONS = 4

/**
 * A couple whose every ancestor is known, up to the same top row. One top
 * couple counts twice: one daughter leads down to him, the other to her.
 */
const familyWithFullAncestry = () => {
  const operations: Operation[] = []
  const person = (id: EntityId) => {
    operations.push({
      person: personSchema.parse({
        birth: null,
        birthSurname: null,
        death: null,
        givenNames: id,
        id,
        ink: null,
        livingOverride: null,
        notes: '',
        portraitPhotoId: null,
        sex: 'unknown',
        surname: 'Morel'
      }),
      type: 'person.create'
    })
    return id
  }
  const couple = (
    first: EntityId,
    second: EntityId,
    children: readonly EntityId[]
  ) => {
    operations.push({
      type: 'union.create',
      union: {
        end: null,
        id: `${first}--${second}`,
        kind: 'marriage',
        partnerIds: [first, second],
        start: null
      }
    })
    for (const childId of children) {
      for (const parentId of [first, second]) {
        operations.push({
          filiation: {
            childId,
            id: `${parentId}--${childId}`,
            kind: 'birth',
            parentId
          },
          type: 'filiation.create'
        })
      }
    }
  }
  const withAncestors = (id: EntityId, generations: number): EntityId => {
    person(id)
    if (generations > 0) {
      couple(
        withAncestors(`${id}-f`, generations - 1),
        withAncestors(`${id}-m`, generations - 1),
        [id]
      )
    }
    return id
  }
  const lineFrom = (daughter: EntityId) => {
    let current = daughter
    for (let above = 1; above < LINE_GENERATIONS; above++) {
      const child = person(`${daughter}-${above}`)
      couple(withAncestors(`${child}-father`, above), current, [child])
      current = child
    }
    return current
  }

  couple(person('shared-father'), person('shared-mother'), [
    person('his'),
    person('her')
  ])
  couple(lineFrom('his'), lineFrom('her'), [person('one'), person('two')])

  const family = replayOperations(operations)
  if (family.status === 'failure') throw new Error('The family is refused')
  return family.data
}

describe('[tree-layout] a couple whose every ancestor is known', () => {
  it('[tree-layout] hangs every ancestor over their child, no family left beside the tree', () => {
    const family = familyWithFullAncestry()
    const layout = layoutWholeFamily(family)

    expect(layoutDefects(layout)).toEqual({
      crossingLines: [],
      duplicateKeys: [],
      linesUnderCards: [],
      offTheirRow: [],
      overlapping: []
    })
    // A family standing beside the tree repeats whoever married in.
    expect(layout.cards).toHaveLength(family.persons.size)
  })
})

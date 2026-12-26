import { describe, expect, it } from 'vitest'

import type { Operation } from '@arbor/protocol/operation'

import { DEMO_FAMILY_OPERATIONS } from '../family/demo-family'
import { replayOperations } from '../family/replay-operations'
import { generatedFamily, MARRIED_IN_PARENTS_SURNAME } from './generated-family'
import { layoutDefects } from './layout-defects'
import { layoutWholeFamily } from './layout-whole-family'
import type { TreeCard, TreeLayout } from './tree-layout'
import { rowY } from './tree-metrics'

const demoFamily = () => {
  const family = replayOperations(DEMO_FAMILY_OPERATIONS)
  if (family.status === 'failure') throw new Error('The demo family is refused')
  return family.data
}

/** The demo family with as many more children of Louis and Hélène, each married, as it takes for their bar to reach under Louis and Yvonne. */
const demoFamilyWithManyChildrenOfHelene = () => {
  const extraChildren = ['odette', 'paul', 'rose', 'jean'].flatMap(
    (givenNames): Operation[] => {
      const childId = `${givenNames}-morel`
      const partnerId = `${givenNames}-partner`
      const person = (id: string, given: string): Operation => ({
        person: {
          birth: null,
          birthSurname: null,
          death: null,
          givenNames: given,
          id,
          ink: null,
          livingOverride: null,
          notes: '',
          place: null,
          portraitPhotoId: null,
          sex: 'unknown',
          surname: 'Morel'
        },
        type: 'person.create'
      })
      return [
        person(childId, givenNames),
        person(partnerId, `${givenNames} partner`),
        ...['louis-morel', 'helene-roux'].map(
          (parentId): Operation => ({
            filiation: {
              childId,
              id: `${parentId}--${childId}`,
              kind: 'birth',
              parentId
            },
            type: 'filiation.create'
          })
        ),
        {
          type: 'union.create',
          union: {
            end: null,
            id: `${childId}--${partnerId}`,
            kind: 'marriage',
            partnerIds: [childId, partnerId],
            start: null
          }
        }
      ]
    }
  )
  const family = replayOperations([...DEMO_FAMILY_OPERATIONS, ...extraChildren])
  if (family.status === 'failure') throw new Error('The family is refused')
  return family.data
}

/** A small family told as couples and their children, everyone named by their id. */
const familyOf = (
  couples: readonly {
    children: readonly string[]
    partners: readonly [string, string]
  }[]
) => {
  const personIds = new Set(
    couples.flatMap(({ children, partners }) => [...partners, ...children])
  )
  const family = replayOperations([
    ...[...personIds].map(
      (id): Operation => ({
        person: {
          birth: null,
          birthSurname: null,
          death: null,
          givenNames: id,
          id,
          ink: null,
          livingOverride: null,
          notes: '',
          place: null,
          portraitPhotoId: null,
          sex: 'unknown',
          surname: 'Morel'
        },
        type: 'person.create'
      })
    ),
    ...couples.flatMap(({ children, partners }): Operation[] => [
      {
        type: 'union.create',
        union: {
          end: null,
          id: partners.join('--'),
          kind: 'marriage',
          partnerIds: [...partners],
          start: null
        }
      },
      ...children.flatMap((childId) =>
        partners.map(
          (parentId): Operation => ({
            filiation: {
              childId,
              id: `${parentId}--${childId}`,
              kind: 'birth',
              parentId
            },
            type: 'filiation.create'
          })
        )
      )
    ])
  ])
  if (family.status === 'failure') throw new Error('The family is refused')
  return family.data
}

const NO_DEFECT = {
  crossingLines: [],
  duplicateKeys: [],
  linesUnderCards: [],
  offTheirRow: [],
  overlapping: []
}

const personCard = (layout: TreeLayout, personId: string): TreeCard => {
  const card = layout.cards.find(
    (candidate) =>
      candidate.kind === 'person' && candidate.personId === personId
  )
  if (card === undefined) throw new Error(`${personId} is not drawn`)
  return card
}

const descentTo = (layout: TreeLayout, childId: string) =>
  layout.connectors.flatMap((connector) =>
    connector.kind === 'descent' && connector.childId === childId
      ? connector.filiations.map(
          ({ kind, parentId }) => `${parentId} (${kind})`
        )
      : []
  )

const drawnPersonIds = (layout: TreeLayout) =>
  layout.cards.flatMap((card) => (card.kind === 'person' ? card.personId : []))

const firstDrawnPersonIds = (layout: TreeLayout) =>
  layout.cards.flatMap((card) =>
    card.kind === 'person' && !card.isRepeated ? card.personId : []
  )

describe('[tree-layout] the whole family', () => {
  it('[tree-layout] draws every person of the demo family once, leaving the bin out', () => {
    const family = demoFamily()
    const layout = layoutWholeFamily(family)

    const expected = [...family.persons.keys()].filter(
      (personId) => !family.binnedPersonIds.has(personId)
    )
    expect(drawnPersonIds(layout).toSorted()).toEqual(expected.toSorted())
  })

  it('[tree-layout] starts from the founder with the most descendants', () => {
    const layout = layoutWholeFamily(demoFamily())

    const topRow = layout.cards
      .filter((card) => card.y === rowY(1))
      .flatMap((card) => (card.kind === 'person' ? card.personId : []))
    expect(topRow).toEqual(['marie-le-goff', 'auguste-morel'])
  })

  it('[tree-layout] lays the demo family out with no misreadable card or line', () => {
    expect(layoutDefects(layoutWholeFamily(demoFamily()))).toEqual(NO_DEFECT)
  })

  it('[tree-layout] keeps the children of each of two unions under their own side, no line crossing another', () => {
    expect(
      layoutDefects(layoutWholeFamily(demoFamilyWithManyChildrenOfHelene()))
    ).toEqual(NO_DEFECT)
  })

  it('[tree-layout] lays a 300-person family out with no misreadable card or line', () => {
    expect(layoutDefects(layoutWholeFamily(generatedFamily(300)))).toEqual(
      NO_DEFECT
    )
  })

  it('[tree-layout] draws everyone of a 300-person family once, the parents of whoever married in included', () => {
    const family = generatedFamily(300)
    const layout = layoutWholeFamily(family)

    const marriedInParents = [...family.persons.values()].filter(
      ({ surname }) => surname === MARRIED_IN_PARENTS_SURNAME
    )
    expect(marriedInParents.length).toBeGreaterThan(0)
    expect(firstDrawnPersonIds(layout).toSorted()).toEqual(
      [...family.persons.keys()].toSorted()
    )
  })

  it('[tree-layout] hangs the parents of both partners over their couple, nobody drawn twice', () => {
    const layout = layoutWholeFamily(
      familyOf([
        { children: ['son', 'daughter'], partners: ['father', 'ex-wife'] },
        { children: ['father'], partners: ['his-father', 'his-mother'] },
        { children: ['ex-wife'], partners: ['her-father', 'her-mother'] }
      ])
    )

    expect(layoutDefects(layout)).toEqual(NO_DEFECT)
    expect(drawnPersonIds(layout)).toHaveLength(8)
    expect(descentTo(layout, 'ex-wife').toSorted()).toEqual([
      'her-father (birth)',
      'her-mother (birth)'
    ])
    expect(personCard(layout, 'her-father').y).toBe(
      personCard(layout, 'his-father').y
    )
  })

  it('[tree-layout] keeps his parents over him once her sister makes her family the widest', () => {
    const layout = layoutWholeFamily(
      familyOf([
        { children: ['son', 'daughter'], partners: ['father', 'ex-wife'] },
        { children: ['father'], partners: ['his-father', 'his-mother'] },
        {
          children: ['ex-wife', 'her-sister'],
          partners: ['her-father', 'her-mother']
        }
      ])
    )

    expect(layoutDefects(layout)).toEqual(NO_DEFECT)
    expect(drawnPersonIds(layout)).toHaveLength(9)
    expect(descentTo(layout, 'father').toSorted()).toEqual([
      'his-father (birth)',
      'his-mother (birth)'
    ])
  })

  it('[tree-layout] hangs the family of whoever married a middle child, in-laws of in-laws included', () => {
    const layout = layoutWholeFamily(
      familyOf([
        { children: ['eldest', 'middle', 'youngest'], partners: ['a', 'b'] },
        { children: ['cousin'], partners: ['eldest', 'eldest-wife'] },
        { children: ['grandson', 'other'], partners: ['middle', 'wife'] },
        { children: ['sister', 'wife', 'brother'], partners: ['c', 'd'] },
        { children: ['niece'], partners: ['sister', 'sister-husband'] },
        { children: ['d', 'd-brother'], partners: ['e', 'f'] },
        { children: ['baby'], partners: ['grandson', 'bride'] },
        { children: ['bride'], partners: ['g', 'h'] }
      ])
    )

    expect(layoutDefects(layout)).toEqual(NO_DEFECT)
    expect(drawnPersonIds(layout)).toHaveLength(
      new Set(drawnPersonIds(layout)).size
    )
  })

  it('[tree-layout] stands a family beside the tree, whoever married in repeated, when hanging it would cross a line', () => {
    const layout = layoutWholeFamily(
      familyOf([
        { children: ['one', 'two', 'three'], partners: ['a', 'b'] },
        { children: ['wife-1'], partners: ['c1', 'd1'] },
        { children: ['wife-2'], partners: ['c2', 'd2'] },
        { children: ['wife-3'], partners: ['c3', 'd3'] },
        { children: [], partners: ['one', 'wife-1'] },
        { children: [], partners: ['two', 'wife-2'] },
        { children: [], partners: ['three', 'wife-3'] }
      ])
    )

    expect(layoutDefects(layout)).toEqual(NO_DEFECT)
    expect(
      layout.cards.filter((card) => card.kind === 'person' && card.isRepeated)
    ).toHaveLength(1)
  })

  it('[tree-layout] leaves someone tied to no one off the canvas', () => {
    const family = demoFamily()
    const marie = family.persons.get('marie-le-goff')
    if (marie === undefined) throw new Error('Marie is not in the demo family')
    const loner = { ...marie, id: 'loner' }
    const persons = new Map(family.persons).set('loner', loner)

    expect(
      drawnPersonIds(layoutWholeFamily({ ...family, persons }))
    ).not.toContain('loner')
  })

  it('[tree-layout] keeps every couple side by side', () => {
    for (const family of [demoFamily(), generatedFamily(300)]) {
      const unionLines = layoutWholeFamily(family).connectors.filter(
        ({ kind }) => kind === 'union'
      )
      expect(unionLines.every(({ points }) => points.length === 2)).toBe(true)
    }
  })

  it('[tree-layout] puts the second partner on the right and the first on the left', () => {
    const layout = layoutWholeFamily(demoFamily())

    expect(personCard(layout, 'helene-roux').x).toBeLessThan(
      personCard(layout, 'louis-morel').x
    )
    expect(personCard(layout, 'yvonne-guerin').x).toBeGreaterThan(
      personCard(layout, 'louis-morel').x
    )
  })

  it('[tree-layout] puts an unknown other parent on the right', () => {
    const layout = layoutWholeFamily(demoFamily())
    const jeanne = personCard(layout, 'jeanne-morel')

    const unknownBeside = layout.cards.filter(
      (card) => card.kind === 'unknown-parent' && card.y === jeanne.y
    )
    expect(unknownBeside).toHaveLength(1)
    expect(unknownBeside[0]?.x).toBeGreaterThan(jeanne.x)
  })

  it('[tree-layout] names the children an unknown other parent is missing for', () => {
    const unknown = layoutWholeFamily(demoFamily()).cards.find(
      (card) => card.kind === 'unknown-parent'
    )

    expect(unknown).toMatchObject({ childIds: ['rene-morel'] })
  })

  it('[tree-layout] tells both filiations of a child adopted by a parent’s partner', () => {
    expect(descentTo(layoutWholeFamily(demoFamily()), 'lucie-morel')).toEqual([
      'anne-morel (birth)',
      'sophie-garnier (adoption)'
    ])
  })

  it('[tree-layout] hangs a step-child under the union with their parent', () => {
    expect(descentTo(layoutWholeFamily(demoFamily()), 'thomas-bertin')).toEqual(
      ['pierre-morel (step)', 'odile-bertin (birth)']
    )
  })
})

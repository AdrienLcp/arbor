import type { EntityId } from '@arbor/protocol/entity-id'

import type { FamilyState } from '../family/family-state'
import { type FamilyLineage, familyLineage } from './family-lineage'
import { arrangeFamilyTree, type FamilyTree, waysToHang } from './family-trees'
import { joinedDrawings, shiftedDrawing, type TreeDrawing } from './hung-tree'
import { EMPTY_TREE_LAYOUT, type TreeLayout } from './tree-layout'
import { CARD_HEIGHT, CARD_WIDTH, FAMILIES_GAP } from './tree-metrics'

const descendantsOf = (lineage: FamilyLineage, personId: EntityId) => {
  const reached = new Set<EntityId>()
  const toVisit = [personId]
  for (
    let current = toVisit.pop();
    current !== undefined;
    current = toVisit.pop()
  ) {
    for (const { childId } of lineage.childLinksOf(current)) {
      if (reached.has(childId)) continue
      reached.add(childId)
      toVisit.push(childId)
    }
  }
  return reached
}

const isTied = (lineage: FamilyLineage, personId: EntityId) =>
  lineage.parentLinksOf(personId).length > 0 ||
  lineage.childLinksOf(personId).length > 0 ||
  lineage.unionsOf(personId).length > 0

/** The founder whose descendancy draws the most people not drawn yet, someone tied to others before someone alone. */
const widestFounder = (
  lineage: FamilyLineage,
  drawn: ReadonlySet<EntityId>
): EntityId | null => {
  const founders = lineage.personIds
    .filter((personId) => lineage.parentLinksOf(personId).length === 0)
    .map((personId) => ({
      count: [personId, ...descendantsOf(lineage, personId)].filter(
        (id) => !drawn.has(id)
      ).length,
      isTied: isTied(lineage, personId),
      personId
    }))
    .filter(({ count }) => count > 0)
  const [widest] = founders.toSorted(
    (left, right) =>
      right.count - left.count || Number(right.isTied) - Number(left.isTied)
  )
  return widest?.personId ?? null
}

/** The furthest ancestor of a person, through the first parent recorded at each generation. */
const topOfLine = (lineage: FamilyLineage, personId: EntityId): EntityId => {
  let topId = personId
  for (;;) {
    const links = lineage.parentLinksOf(topId)
    const link = links.find(({ kind }) => kind === 'birth') ?? links[0]
    if (link === undefined) return topId
    topId = link.parentId
  }
}

/** How many lines lead up from these people to each of their furthest ancestors: more than one when their families share them. */
const linesToFounders = (
  lineage: FamilyLineage,
  personIds: readonly EntityId[]
): ReadonlyMap<EntityId, number> => {
  const founders = new Map<EntityId, number>()
  const add = (
    counts: Map<EntityId, number>,
    personId: EntityId,
    lines: number
  ) => counts.set(personId, (counts.get(personId) ?? 0) + lines)

  let row = new Map(personIds.map((personId) => [personId, 1]))
  while (row.size > 0) {
    const above = new Map<EntityId, number>()
    for (const [personId, lines] of row) {
      const links = lineage.parentLinksOf(personId)
      if (links.length === 0) add(founders, personId, lines)
      for (const { parentId } of links) add(above, parentId, lines)
    }
    row = above
  }
  return founders
}

/**
 * Who the whole tree is drawn down from. Above a starting couple, it is the
 * ancestor their two families share, or the top of the first one's line, so
 * the couple's brothers and sisters stay beside them. Without a couple, it is
 * whoever has no known parent and the most descendants.
 */
export const wholeFamilyRoot = (
  lineage: FamilyLineage,
  startingPersonIds: readonly EntityId[] = []
): EntityId | null => {
  const startingIds = startingPersonIds.filter((id) =>
    lineage.personIds.includes(id)
  )
  const [firstId] = startingIds
  if (firstId === undefined) return widestFounder(lineage, new Set())

  const [mostShared] = [...linesToFounders(lineage, startingIds)].toSorted(
    ([, left], [, right]) => right - left
  )
  return mostShared !== undefined && mostShared[1] > 1
    ? mostShared[0]
    : topOfLine(lineage, firstId)
}

const personIdsDrawnIn = (
  { cards }: TreeDrawing,
  { isRepeated }: { isRepeated: boolean }
) =>
  cards.flatMap((card) =>
    card.kind === 'person' && card.isRepeated === isRepeated
      ? card.personId
      : []
  )

const leftEdge = ({ cards }: TreeDrawing) =>
  Math.min(...cards.map(({ x }) => x))
const rightEdge = ({ cards }: TreeDrawing) =>
  Math.max(...cards.map(({ x }) => x + CARD_WIDTH))

type DrawnTree = { drawing: TreeDrawing; tree: FamilyTree }

const drawnTree = (
  lineage: FamilyLineage,
  tree: FamilyTree
): DrawnTree | null => {
  const draw = arrangeFamilyTree(lineage, tree)
  return draw === null ? null : { drawing: draw(0), tree }
}

/** The trees with `added` hung over someone they draw, `null` when it can hang nowhere without a line to misread. */
const withTreeHung = ({
  added,
  drawn,
  lineage,
  trees
}: {
  added: DrawnTree
  drawn: ReadonlySet<EntityId>
  lineage: FamilyLineage
  trees: readonly DrawnTree[]
}): readonly DrawnTree[] | null => {
  const hostIds = new Set(personIdsDrawnIn(added.drawing, { isRepeated: true }))
  for (const hostId of hostIds) {
    for (const [index, { tree }] of trees.entries()) {
      for (const way of waysToHang({
        added: added.tree,
        hostId,
        lineage,
        tree
      })) {
        const hung = drawnTree(lineage, way)
        if (hung === null) continue
        const bringsSomeoneNew = personIdsDrawnIn(hung.drawing, {
          isRepeated: false
        }).some((personId) => !drawn.has(personId))
        if (bringsSomeoneNew) return trees.with(index, hung)
      }
    }
  }
  return null
}

/**
 * Everyone tied to someone in the family, on shared generation rows: the
 * descendancy of its root and, over each person who married in,
 * the family they come from. A family that finds no place there without a
 * line crossing another stands beside the tree instead, whoever married in
 * repeated under their own parents. People tied to no one wait beside the
 * canvas.
 */
export const layoutWholeFamily = (
  family: FamilyState,
  startingPersonIds: readonly EntityId[] = []
): TreeLayout => {
  const lineage = familyLineage(family)
  const rootId = wholeFamilyRoot(lineage, startingPersonIds)
  if (rootId === null) return EMPTY_TREE_LAYOUT

  const main = drawnTree(lineage, { drawnBefore: new Set(), hung: [], rootId })
  if (main === null) return EMPTY_TREE_LAYOUT
  const tiedLineage: FamilyLineage = {
    ...lineage,
    personIds: lineage.personIds.filter((id) => isTied(lineage, id))
  }
  const drawnIn = (trees: readonly DrawnTree[]) =>
    new Set(
      trees.flatMap(({ drawing }) =>
        personIdsDrawnIn(drawing, { isRepeated: false })
      )
    )

  let trees: readonly DrawnTree[] = [main]
  let drawn = drawnIn(trees)
  for (
    let founderId = widestFounder(tiedLineage, drawn);
    founderId !== null;
    founderId = widestFounder(tiedLineage, drawn)
  ) {
    const added = drawnTree(lineage, {
      drawnBefore: drawn,
      hung: [],
      rootId: founderId
    })
    if (
      added === null ||
      personIdsDrawnIn(added.drawing, { isRepeated: false }).length === 0
    )
      break
    trees = withTreeHung({ added, drawn, lineage, trees }) ?? [...trees, added]
    drawn = drawnIn(trees)
  }

  const { cards, connectors } = trees
    .map(({ drawing }) => drawing)
    .reduce((canvas, drawing) =>
      joinedDrawings([
        canvas,
        shiftedDrawing(
          drawing,
          rightEdge(canvas) + FAMILIES_GAP - leftEdge(drawing)
        )
      ])
    )
  return { cardHeight: CARD_HEIGHT, cards, connectors }
}

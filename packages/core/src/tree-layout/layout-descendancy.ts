import type { EntityId } from '@arbor/protocol/entity-id'

import { blocksFrom, drawsPartner, pathToBlock } from './block-path'
import { slotCards } from './block-slots'
import { descentX, siblingBarY, unionPath } from './connector-paths'
import {
  type DescendancyBlock,
  descendancyBlocks,
  type PartnerGroup,
  type RowEnds
} from './descendancy-blocks'
import type { FamilyLineage } from './family-lineage'
import {
  type BarSpan,
  type HangingTree,
  hungOver,
  joinedDrawings,
  joinedExtents,
  rowExtents,
  type TreeDrawing
} from './hung-tree'
import { layoutDefects } from './layout-defects'
import { tidyTree } from './tidy-tree'
import {
  EMPTY_TREE_LAYOUT,
  type TreeCard,
  type TreeConnector,
  type TreeLayout
} from './tree-layout'
import {
  CARD_HEIGHT,
  CARD_WIDTH,
  type ExtraGaps,
  rowY,
  SIBLING_BLOCK_GAP,
  slotLeft,
  slotsWidth
} from './tree-metrics'

/** The least room between the sibling bars of two families on one row. */
const BAR_CLEARANCE = SIBLING_BLOCK_GAP

/** Each pass widens what overlaps; a family no pass can clear keeps the last one rather than looping. */
const MAX_SPREADING_PASSES = 500

/** The children of one union hanging from their bar, from the parents' anchor to the outermost child. */
type SiblingBar = BarSpan & {
  block: DescendancyBlock
  group: PartnerGroup
}

type Spreading = {
  extraGapsOf: Map<DescendancyBlock, number[]>
  spaceBeforeOf: Map<DescendancyBlock, number>
}

/**
 * The gap the union line of a group crosses, or for a partner further away,
 * the gap just before them: widening it moves this group's anchor right of
 * every group on its left. `null` for a parent alone, whose children hang
 * from their own card.
 */
const anchorGapIndex = (
  { selfSlotIndex }: DescendancyBlock,
  { partnerSlotIndex }: PartnerGroup
): number | null => {
  if (partnerSlotIndex === null) return null
  return Math.abs(partnerSlotIndex - selfSlotIndex) === 1
    ? Math.min(partnerSlotIndex, selfSlotIndex)
    : partnerSlotIndex - 1
}

const placeBlocks = ({
  hostId,
  hostReach = 0,
  lineage,
  root,
  spreading: { extraGapsOf, spaceBeforeOf }
}: {
  hostId: EntityId | null
  /** How far right of their tidy place the host stands. */
  hostReach?: number
  lineage: FamilyLineage
  root: DescendancyBlock
  spreading: Spreading
}) => {
  const extraGaps = (block: DescendancyBlock): ExtraGaps =>
    extraGapsOf.get(block) ?? []
  const widthOf = (block: DescendancyBlock) =>
    slotsWidth(block.slots.length, extraGaps(block))

  const nodes = tidyTree({
    childrenOf: (block) => block.childBlocks,
    root,
    spaceBefore: (block) => spaceBeforeOf.get(block) ?? 0,
    widthOf
  }).descendants()
  const leftOf = new Map(
    nodes.map(({ data: block, x }) => [
      block,
      x - widthOf(block) / 2 + (block.personId === hostId ? hostReach : 0)
    ])
  )
  const slotLeftIn = (block: DescendancyBlock, index: number) =>
    slotLeft({
      extraGaps: extraGaps(block),
      index,
      left: leftOf.get(block) ?? 0
    })
  const selfCenterOf = (block: DescendancyBlock) =>
    slotLeftIn(block, block.selfSlotIndex) + CARD_WIDTH / 2

  const cardsOf = (block: DescendancyBlock) =>
    slotCards({
      blockKey: block.personId,
      extraGaps: extraGaps(block),
      left: leftOf.get(block) ?? 0,
      lineage,
      slots: block.slots,
      y: rowY(block.generation)
    })

  const drawingOf = (block: DescendancyBlock) => {
    const y = rowY(block.generation)
    const bars: SiblingBar[] = []
    const connectors = block.groups.flatMap(
      (group, stagger): TreeConnector[] => {
        const { partnerSlotIndex } = group
        const path =
          partnerSlotIndex === null
            ? null
            : unionPath({
                areNeighbours:
                  Math.abs(partnerSlotIndex - block.selfSlotIndex) === 1,
                firstLeft: slotLeftIn(block, block.selfSlotIndex),
                secondLeft: slotLeftIn(block, partnerSlotIndex),
                stagger,
                y
              })
        const union: TreeConnector[] =
          path === null
            ? []
            : [{ kind: 'union', points: path.points, union: group.union }]
        if (group.children.length === 0) return union

        const anchor = path?.anchor ?? {
          x: selfCenterOf(block),
          y: y + CARD_HEIGHT
        }

        const barY = siblingBarY({ stagger, y })
        const children = group.children.map(({ block: child, filiations }) => ({
          child,
          filiations,
          x: descentX({ childX: selfCenterOf(child), stemX: anchor.x })
        }))
        const childXs = children.map(({ x }) => x)
        const from = Math.min(anchor.x, ...childXs)
        const to = Math.max(anchor.x, ...childXs)
        bars.push({
          block,
          from,
          generation: block.generation,
          group,
          leadsToHost: children.some(({ child }) => child.personId === hostId),
          to
        })
        return [
          ...union,
          { kind: 'siblings', points: [anchor, { x: anchor.x, y: barY }] },
          {
            kind: 'siblings',
            points: [
              { x: from, y: barY },
              { x: to, y: barY }
            ]
          },
          ...children.map(
            ({ child, filiations, x }): TreeConnector => ({
              childId: child.personId,
              filiations,
              kind: 'descent',
              points: [
                { x, y: barY },
                { x, y: rowY(child.generation) }
              ]
            })
          )
        ]
      }
    )
    return { bars, cards: cardsOf(block), connectors }
  }

  return new Map(
    nodes.map(({ data: block }) => [block, drawingOf(block)] as const)
  )
}

type PlacedBlocks = ReturnType<typeof placeBlocks>

/** Where the path first has a neighbour on that side, going up: the one of the two that stands on the right. */
const rightOfBranching = (
  path: readonly DescendancyBlock[],
  side: HangingTree['side']
): DescendancyBlock | null => {
  for (const [index, block] of [...path.entries()].toReversed()) {
    const parent = path[index - 1]
    if (parent === undefined) return null
    const siblings = parent.childBlocks
    const position = siblings.indexOf(block)
    if (side === 'left' && position > 0) return block
    const next = siblings[position + 1]
    if (side === 'right' && next !== undefined) return next
  }
  return null
}

type Hanging =
  | { drawings: readonly TreeDrawing[]; status: 'hung' }
  | { before: DescendancyBlock; missing: number; status: 'crowded' }
  | { status: 'impossible' }

/** How often one block may move aside for a hung tree before that tree is given up: a gap no push widens would never clear. */
const MAX_PUSHES_PER_BLOCK = 8

const NEGLIGIBLE_ROOM = 0.5

type HostedTree = {
  block: DescendancyBlock
  /** What stands past the tree, away from the host's partner. */
  outer: ReadonlySet<DescendancyBlock>
  path: readonly DescendancyBlock[]
  tree: HangingTree
}

/** Each tree with the block of its host, the highest hosts first: the family of someone lower reaches higher rows only further out, so it goes around theirs without crossing their lines. `null` when someone is not drawn. */
const hostedTrees = (
  root: DescendancyBlock,
  hung: readonly HangingTree[]
): readonly HostedTree[] | null => {
  const order = blocksFrom(root)
  const hosted = hung.flatMap((tree): HostedTree[] => {
    const path = pathToBlock(root, drawsPartner(tree.hostId))
    const block = path.at(-1)
    if (block === undefined) return []
    const position = order.indexOf(block)
    const outer =
      tree.side === 'left'
        ? order.slice(0, position).filter((other) => !path.includes(other))
        : order.slice(position + blocksFrom(block).length)
    return [{ block, outer: new Set(outer), path, tree }]
  })
  return hosted.length < hung.length
    ? null
    : hosted.toSorted((left, right) => left.path.length - right.path.length)
}

/** The trees of those who married in, each over its host. */
const hangTrees = (
  placed: PlacedBlocks,
  hosted: readonly HostedTree[]
): Hanging => {
  const reached = [...placed].map(([block, drawing]) => ({
    block,
    extents: rowExtents(drawing)
  }))
  const drawings: TreeDrawing[] = []

  for (const { block, outer, path, tree } of hosted) {
    const host = placed
      .get(block)
      ?.cards.find((card) => card.personId === tree.hostId)
    if (host === undefined) return { status: 'impossible' }
    const { inside = [], outside = [] } = Object.groupBy(reached, (one) =>
      outer.has(one.block) ? 'outside' : 'inside'
    )

    const over = hungOver({
      hostX: host.x,
      inner: joinedExtents(inside.map(({ extents }) => extents)),
      outer: joinedExtents(outside.map(({ extents }) => extents)),
      tree
    })
    if (over === null) return { status: 'impossible' }
    if (over.missing > NEGLIGIBLE_ROOM) {
      const before = rightOfBranching(path, tree.side)
      return before === null
        ? { status: 'impossible' }
        : { before, missing: over.missing, status: 'crowded' }
    }
    reached.push({ block, extents: rowExtents(over.drawing) })
    drawings.push(over.drawing)
  }
  return { drawings, status: 'hung' }
}

const cardPoints = ({ x, y }: TreeCard) => [
  { x, y },
  { x: x + CARD_WIDTH, y: y + CARD_HEIGHT }
]

const boxOf = (points: readonly { x: number; y: number }[]) => ({
  bottom: Math.max(...points.map(({ y }) => y)),
  left: Math.min(...points.map(({ x }) => x)),
  right: Math.max(...points.map(({ x }) => x)),
  top: Math.min(...points.map(({ y }) => y))
})

/** Whether nothing of a hung tree can be misread for something of the drawing around it. */
const isReadableIn = (whole: TreeDrawing, part: TreeDrawing) => {
  const around = boxOf([
    ...part.cards.flatMap(cardPoints),
    ...part.connectors.flatMap(({ points }) => points)
  ])
  const isNear = (points: readonly { x: number; y: number }[]) => {
    const box = boxOf(points)
    return (
      box.left <= around.right &&
      box.right >= around.left &&
      box.top <= around.bottom &&
      box.bottom >= around.top
    )
  }
  const defects = layoutDefects({
    cardHeight: CARD_HEIGHT,
    cards: whole.cards.filter((card) => isNear(cardPoints(card))),
    connectors: whole.connectors.filter(({ points }) => isNear(points))
  })
  return Object.values(defects).every((found) => found.length === 0)
}

type CrowdedBars = { left: SiblingBar; missing: number; right: SiblingBar }

/**
 * Two bars of one row close enough for a line of one to run into the
 * other, from the lowest row up and left to right: spreading a row apart
 * never changes the rows below it.
 */
const firstCrowdedBars = (bars: readonly SiblingBar[]): CrowdedBars | null => {
  const ordered = bars.toSorted(
    (left, right) =>
      right.generation - left.generation || left.from - right.from
  )
  for (const [index, left] of ordered.entries()) {
    const right = ordered
      .slice(index + 1)
      .find(
        (candidate) =>
          candidate.generation === left.generation &&
          candidate.from < left.to + BAR_CLEARANCE
      )
    if (right !== undefined) {
      return { left, missing: left.to + BAR_CLEARANCE - right.from, right }
    }
  }
  return null
}

/**
 * Makes room where two families' bars would share a stretch of row: the
 * parents of one couple stand further apart, two separate blocks move apart.
 */
const spreadApart = (
  { extraGapsOf, spaceBeforeOf }: Spreading,
  { left, missing, right }: CrowdedBars
) => {
  if (left.block !== right.block) {
    spaceBeforeOf.set(
      right.block,
      (spaceBeforeOf.get(right.block) ?? 0) + missing
    )
    return
  }
  const gaps = extraGapsOf.get(left.block) ?? []
  const widened = [
    anchorGapIndex(left.block, left.group),
    anchorGapIndex(right.block, right.group)
  ]
    .filter((gapIndex) => gapIndex !== null)
    .reduce(
      (current, gapIndex) =>
        Array.from(
          { length: Math.max(current.length, gapIndex + 1) },
          (_, index) =>
            (current[index] ?? 0) + (index === gapIndex ? 2 * missing : 0)
        ),
      gaps
    )
  extraGapsOf.set(left.block, widened)
}

type Descendancy = {
  depth: number
  /** People another tree of the same canvas already draws: see `descendancyBlocks`. */
  drawnBefore?: ReadonlySet<EntityId>
  /** Whoever hangs this tree over another one: see `HangingTree`. */
  hostId?: EntityId | null
  hung?: readonly HangingTree[]
  lineage: FamilyLineage
  rootId: EntityId
  rowEnds?: RowEnds
}

/**
 * `rootId` and their descendants down to `depth` generations, partners
 * beside them, and over each partner in `hung` the family they come from.
 * Each union's children hang under its own side, and no two sibling bars
 * share a stretch of row, so no line crosses another. `null` when a hung
 * tree finds no readable place.
 */
export const arrangeDescendancy = ({
  depth,
  drawnBefore,
  hostId = null,
  hung = [],
  lineage,
  rootId,
  rowEnds
}: Descendancy): ((hostReach: number) => TreeDrawing) | null => {
  const root = descendancyBlocks({
    depth,
    drawnBefore,
    hostId,
    lineage,
    rootId,
    rowEnds
  })
  const hosted = hostedTrees(root, hung)
  if (hosted === null) return null
  const spreading: Spreading = {
    extraGapsOf: new Map(),
    spaceBeforeOf: new Map()
  }

  const pushesOf = new Map<DescendancyBlock, number>()
  let hanging: Hanging = { drawings: [], status: 'hung' }
  for (let pass = 1; pass < MAX_SPREADING_PASSES; pass += 1) {
    const placed = placeBlocks({ hostId, lineage, root, spreading })
    const crowded = firstCrowdedBars(
      [...placed.values()].flatMap(({ bars }) => bars)
    )
    if (crowded !== null) {
      spreadApart(spreading, crowded)
      continue
    }
    hanging = hangTrees(placed, hosted)
    if (hanging.status !== 'crowded') break
    const pushes = (pushesOf.get(hanging.before) ?? 0) + 1
    if (pushes > MAX_PUSHES_PER_BLOCK) break
    pushesOf.set(hanging.before, pushes)
    spreading.spaceBeforeOf.set(
      hanging.before,
      (spreading.spaceBeforeOf.get(hanging.before) ?? 0) + hanging.missing
    )
  }
  if (hanging.status !== 'hung') return null
  const hungDrawings = hanging.drawings

  const draw = (hostReach: number) =>
    joinedDrawings([
      ...placeBlocks({ hostId, hostReach, lineage, root, spreading }).values(),
      ...hungDrawings
    ])
  const whole = draw(0)
  return hungDrawings.every((drawing) => isReadableIn(whole, drawing))
    ? draw
    : null
}

/** `rootId`'s descendancy alone, nobody's own family hung over it. */
export const layoutDescendancy = (
  descendancy: Omit<Descendancy, 'hostId' | 'hung' | 'rowEnds'>
): TreeLayout => {
  const draw = arrangeDescendancy(descendancy)
  if (draw === null) return EMPTY_TREE_LAYOUT
  const { cards, connectors } = draw(0)
  return { cardHeight: CARD_HEIGHT, cards, connectors }
}

import type { TreePoint } from '@arbor/core/tree-layout/tree-layout'
import { UNION_WORDS_WIDTH } from '@arbor/core/tree-layout/tree-metrics'

/** The least height a union's words need between two cards one above the other. */
const UNION_WORDS_HEIGHT = 40

const middleOf = (from: TreePoint, to: TreePoint): TreePoint => ({
  x: (from.x + to.x) / 2,
  y: (from.y + to.y) / 2
})

/** The middle of a union line, where its words sit: between neighbours, the gap; for a bracket, its top. */
export const unionMiddle = (points: readonly TreePoint[]): TreePoint => {
  const [first, second, third] = points
  if (first === undefined || second === undefined) return { x: 0, y: 0 }
  return third === undefined ? middleOf(first, second) : middleOf(second, third)
}

/** Whether the words sit in the gap between two cards, where only a narrow pill fits: on a line straight across it, or on the upright of a line between partners who are not level. A bracket over the row leaves them its whole width. */
export const isBetweenCards = ([, second, third]: readonly TreePoint[]) =>
  third === undefined || second?.x === third.x

/** Whether a union's words fit between the two cards without covering a name: partners stuck together say it by touching. */
export const hasRoomForWords = (points: readonly TreePoint[]): boolean => {
  const [from, second] = points
  const to = points.at(-1)
  if (from === undefined || second === undefined || to === undefined)
    return false
  const isBracket = second.y < Math.min(from.y, to.y)
  if (isBracket) return true
  const leavesDownwards = from.x === second.x
  return leavesDownwards
    ? to.y - from.y >= UNION_WORDS_HEIGHT
    : to.x - from.x >= UNION_WORDS_WIDTH
}

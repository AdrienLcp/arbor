import type { TreePoint } from '@arbor/core/tree-layout/tree-layout'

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

type Point = { x: number; y: number }

/** A mouse's notch, 100 pixels of wheel, zooms by about a tenth. */
const ZOOM_PER_PIXEL = 0.001
/** Past this, one turn of a free-spinning wheel would cross the whole tree. */
const LONGEST_TURN = 120
/** A trackpad's pinch comes as a wheel with Ctrl held, a few pixels at a time. */
const PINCH_GAIN = 10
/** Firefox may count a wheel in lines, three to a notch. */
const PIXELS_PER_LINE = 100 / 3

/** What one wheel event multiplies the scale by: over 1 turned away from the visitor, under 1 toward them. */
export const wheelZoomFactor = ({
  ctrlKey,
  deltaMode,
  deltaY
}: Pick<WheelEvent, 'ctrlKey' | 'deltaMode' | 'deltaY'>): number => {
  const pixels =
    deltaY *
    (deltaMode === 0 ? 1 : PIXELS_PER_LINE) *
    (ctrlKey ? PINCH_GAIN : 1)
  const turn = Math.min(LONGEST_TURN, Math.max(-LONGEST_TURN, pixels))
  return Math.exp(-turn * ZOOM_PER_PIXEL)
}

/** Where the plane goes when its scale changes, so what lies under `point` stays under it. */
export const zoomedAround = ({
  from,
  point,
  position,
  to
}: {
  from: number
  point: Point
  position: Point
  to: number
}): Point => ({
  x: point.x - ((point.x - position.x) * to) / from,
  y: point.y - ((point.y - position.y) * to) / from
})

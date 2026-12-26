import { classNames } from '@adrienlcp/react'
import type React from 'react'
import { useEffect, useEffectEvent, useState } from 'react'

import type { EntityId } from '@arbor/protocol/entity-id'

import './choosing-frame.sass'

type Frame = { height: number; left: number; top: number; width: number }

type ChoosingFrameProps = {
  canvas: React.RefObject<HTMLElement | null>
  chosenIds: ReadonlySet<EntityId>
  /** Whether a press on the paper draws the frame; else it takes Shift, and a bare press pans. */
  isChoosing: boolean
  onChoose: (personIds: ReadonlySet<EntityId>) => void
  /** Everyone's sticker on the canvas. */
  stickers: () => readonly { element: Element; personId: EntityId }[]
}

const NO_FRAME: Frame = { height: 0, left: 0, top: 0, width: 0 }

const isSameSet = (
  first: ReadonlySet<EntityId>,
  second: ReadonlySet<EntityId>
) => first.size === second.size && first.isSubsetOf(second)

/** A frame drawn with the mouse on the paper, choosing everyone it touches on top of those chosen already. A finger pans instead. */
export const ChoosingFrame: React.FC<ChoosingFrameProps> = ({
  canvas,
  chosenIds,
  isChoosing,
  onChoose,
  stickers
}) => {
  const [frame, setFrame] = useState(NO_FRAME)
  const [isDrawing, setIsDrawing] = useState(false)

  const startsFrame = useEffectEvent(
    ({ button, pointerType, shiftKey, target }: PointerEvent) =>
      button === 0 &&
      pointerType === 'mouse' &&
      (isChoosing || shiftKey) &&
      target instanceof Element &&
      target.closest('.tree-viewport') !== null &&
      target.closest('button') === null
  )
  const alreadyChosen = useEffectEvent(() => chosenIds)
  const choose = useEffectEvent(onChoose)
  const stickersNow = useEffectEvent(stickers)

  useEffect(() => {
    const paper = canvas.current
    if (paper === null) return
    let stopDrawing: (() => void) | null = null

    const start = (event: PointerEvent) => {
      if (!startsFrame(event)) return
      const before = alreadyChosen()
      let chosen = before
      const corner = paper.getBoundingClientRect()
      // The tree stays still while the frame is drawn: everyone is measured once.
      const people = stickersNow().map(({ element, personId }) => ({
        box: element.getBoundingClientRect(),
        personId
      }))

      const draw = ({ clientX, clientY }: PointerEvent) => {
        const left = Math.min(event.clientX, clientX)
        const right = Math.max(event.clientX, clientX)
        const top = Math.min(event.clientY, clientY)
        const bottom = Math.max(event.clientY, clientY)
        setIsDrawing(true)
        setFrame({
          height: bottom - top,
          left: left - corner.left,
          top: top - corner.top,
          width: right - left
        })
        const touched = people.filter(
          ({ box }) =>
            box.left < right &&
            box.right > left &&
            box.top < bottom &&
            box.bottom > top
        )
        const next = before.union(
          new Set(touched.map(({ personId }) => personId))
        )
        if (isSameSet(next, chosen)) return
        chosen = next
        choose(next)
      }
      /** The canvas would pan under the frame. */
      const keepStill = (move: Event) => move.stopPropagation()
      const end = () => stopDrawing?.()

      window.addEventListener('pointermove', draw)
      window.addEventListener('pointerup', end)
      window.addEventListener('pointercancel', end)
      window.addEventListener('mousemove', keepStill, { capture: true })
      stopDrawing = () => {
        window.removeEventListener('pointermove', draw)
        window.removeEventListener('pointerup', end)
        window.removeEventListener('pointercancel', end)
        window.removeEventListener('mousemove', keepStill, { capture: true })
        setIsDrawing(false)
        stopDrawing = null
      }
    }

    paper.addEventListener('pointerdown', start)
    return () => {
      paper.removeEventListener('pointerdown', start)
      stopDrawing?.()
    }
  }, [canvas])

  return (
    <div
      aria-hidden='true'
      className={classNames('choosing-frame', isDrawing && 'is-drawing')}
      style={{
        '--frame-height': `${frame.height}px`,
        '--frame-width': `${frame.width}px`,
        '--x': `${frame.left}px`,
        '--y': `${frame.top}px`
      }}
    />
  )
}

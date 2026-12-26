import { useEffect, useEffectEvent, useRef, useState } from 'react'

import type { EntityId } from '@arbor/protocol/entity-id'

import { alignedPoint } from '@arbor/core/tree-layout/arrangement'
import type { TreeCard, TreePoint } from '@arbor/core/tree-layout/tree-layout'

import { arrowDirectionOf } from '@/features/family-tree/nearest-card'

/** Moving people by hand: where the held card is, then where it is let go, as points of the drawing. */
export type CardMoves = {
  onDrop: (personId: EntityId, point: TreePoint) => void
  onHold: (personId: EntityId, point: TreePoint) => void
  /** Everyone standing elsewhere than recorded: the one in the hand, and whoever slid aside. */
  movedIds: ReadonlySet<EntityId>
}

/** Pixels a resting finger or mouse may tremble before it is panning the tree instead. */
const PRESS_SLACK = 10
/** How long a press rests on a card before the card comes along with it. */
const HOLD_MS = 280
/** How far one press of an arrow moves a card, in the drawing. */
const KEYBOARD_STEP = 16

const STEPS = {
  down: { x: 0, y: KEYBOARD_STEP },
  left: { x: -KEYBOARD_STEP, y: 0 },
  right: { x: KEYBOARD_STEP, y: 0 },
  up: { x: 0, y: -KEYBOARD_STEP }
} as const

/**
 * Drags a person's card with a press that first rests on it, so that
 * panning the tree from a card never moves anyone, or with Shift and the arrows. `moves` is `null` when nobody may be
 * moved. The handlers go on the canvas, in the capture phase.
 */
export const useCardDrag = ({
  cardHeight,
  cardOfElement,
  cards,
  moves,
  scaleNow
}: {
  cardHeight: number
  cardOfElement: (element: Element) => TreeCard | undefined
  cards: readonly TreeCard[]
  moves: CardMoves | null
  scaleNow: () => number
}) => {
  const [heldKey, setHeldKey] = useState<string | null>(null)
  /** Letting go of a card, or of a tree panned from a card, is a press to the browser: no sheet opens. */
  const hasJustMoved = useRef(false)
  const pressedAt = useRef<TreePoint | null>(null)
  const byKeyboard = useRef<{ card: TreeCard; point: TreePoint } | null>(null)

  const hold = useEffectEvent((card: TreeCard, point: TreePoint) =>
    moves?.onHold(card.personId, point)
  )
  const drop = useEffectEvent((card: TreeCard, point: TreePoint) =>
    moves?.onDrop(card.personId, point)
  )
  const aligned = useEffectEvent(
    (point: TreePoint, others: readonly TreeCard[]) =>
      alignedPoint(point, { cardHeight, others })
  )
  const scale = useEffectEvent(scaleNow)

  /** The press to follow, set by the canvas and listened to on the window until it ends. */
  const [press, setPress] = useState<{
    card: TreeCard
    element: Element
    isTouch: boolean
    /** Where everyone else stood at the press: someone sliding aside would never be reached to be stuck to. */
    others: readonly TreeCard[]
    pointerId: number
    x: number
    y: number
  } | null>(null)

  useEffect(() => {
    if (press === null) return
    const { card, element, isTouch, others, pointerId } = press
    let isHeld = false
    let point: TreePoint = card
    const lift = () => {
      isHeld = true
      hasJustMoved.current = true
      setHeldKey(card.key)
    }
    const waiting = setTimeout(lift, HOLD_MS)
    const end = () => {
      setPress(null)
      setHeldKey(null)
    }
    const follow = (event: PointerEvent) => {
      if (event.pointerId !== pointerId) return
      const travelled = Math.hypot(
        event.clientX - press.x,
        event.clientY - press.y
      )
      if (!isHeld) {
        if (travelled > PRESS_SLACK) end()
        return
      }
      point = aligned(
        {
          x: card.x + (event.clientX - press.x) / scale(),
          y: card.y + (event.clientY - press.y) / scale()
        },
        others
      )
      hold(card, point)
    }
    const letGo = (event: PointerEvent) => {
      if (event.pointerId !== pointerId) return
      if (isHeld && point !== card) drop(card, point)
      end()
    }
    /** A second finger zooms: a card not lifted yet stays where it is. */
    const giveUp = (event: PointerEvent) => {
      if (event.pointerId !== pointerId && !isHeld) end()
    }
    /** The canvas pans under the pointer unless its moves stop at the card it holds. */
    const keepMove = (event: Event) => {
      if (!isHeld) return
      event.stopPropagation()
      if (event.cancelable) event.preventDefault()
    }
    const noMenu = (event: Event) => event.preventDefault()

    window.addEventListener('pointermove', follow)
    window.addEventListener('pointerup', letGo)
    window.addEventListener('pointercancel', letGo)
    window.addEventListener('pointerdown', giveUp)
    window.addEventListener('mousemove', keepMove, { capture: true })
    element.addEventListener('touchmove', keepMove, { passive: false })
    if (isTouch) element.addEventListener('contextmenu', noMenu)
    return () => {
      clearTimeout(waiting)
      window.removeEventListener('pointermove', follow)
      window.removeEventListener('pointerup', letGo)
      window.removeEventListener('pointercancel', letGo)
      window.removeEventListener('pointerdown', giveUp)
      window.removeEventListener('mousemove', keepMove, { capture: true })
      element.removeEventListener('touchmove', keepMove)
      element.removeEventListener('contextmenu', noMenu)
    }
  }, [press])

  const personCardAt = (target: EventTarget): TreeCard | null => {
    const element =
      target instanceof Element ? target.closest('.tree-card') : null
    const card = element === null ? undefined : cardOfElement(element)
    // Parents drawn again over a far child follow that child: only their own sticker is moved.
    return card === undefined || card.isRepeated ? null : card
  }

  const letGoOfKeyboard = () => {
    const moving = byKeyboard.current
    if (moving === null) return
    byKeyboard.current = null
    setHeldKey(null)
    moves?.onDrop(moving.card.personId, moving.point)
  }

  return {
    handlers: {
      onBlurCapture: letGoOfKeyboard,
      onKeyDownCapture: (event: React.KeyboardEvent) => {
        hasJustMoved.current = false
        const direction = event.shiftKey ? arrowDirectionOf(event.key) : null
        const card = personCardAt(event.target)
        if (moves === null || direction === null || card === null) return
        event.preventDefault()
        event.stopPropagation()
        const from = byKeyboard.current?.point ?? card
        const step = STEPS[direction]
        const point = { x: from.x + step.x, y: from.y + step.y }
        byKeyboard.current = { card, point }
        setHeldKey(card.key)
        moves.onHold(card.personId, point)
      },
      onKeyUpCapture: (event: React.KeyboardEvent) => {
        if (event.key === 'Shift') letGoOfKeyboard()
      },
      onPointerDownCapture: (event: React.PointerEvent) => {
        hasJustMoved.current = false
        pressedAt.current = { x: event.clientX, y: event.clientY }
        const card = personCardAt(event.target)
        if (
          moves === null ||
          card === null ||
          event.button !== 0 ||
          !event.isPrimary ||
          !(event.target instanceof Element)
        )
          return
        setPress({
          card,
          element: event.target,
          isTouch: event.pointerType === 'touch',
          others: cards.filter(({ key }) => key !== card.key),
          pointerId: event.pointerId,
          x: event.clientX,
          y: event.clientY
        })
      },
      onPointerMoveCapture: (event: React.PointerEvent) => {
        const start = pressedAt.current
        if (event.buttons === 0 || start === null) return
        const travelled = Math.hypot(
          event.clientX - start.x,
          event.clientY - start.y
        )
        if (travelled > PRESS_SLACK) hasJustMoved.current = true
      }
    },
    hasJustMoved: () => hasJustMoved.current,
    heldKey
  }
}

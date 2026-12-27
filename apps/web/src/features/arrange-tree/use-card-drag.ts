import { prefersReducedMotion } from '@adrienlcp/browser'
import { useEffect, useEffectEvent, useRef, useState } from 'react'

import type { EntityId } from '@arbor/protocol/entity-id'

import {
  type CardSnap,
  cardSnap,
  NO_GUIDES,
  type SnapGuides
} from '@arbor/core/tree-layout/card-snap'
import type { FamilyLineage } from '@arbor/core/tree-layout/family-lineage'
import type { TreeCard, TreePoint } from '@arbor/core/tree-layout/tree-layout'

import { arrowDirectionOf } from '@/features/family-tree/nearest-card'

type CardPoints = ReadonlyMap<EntityId, TreePoint>

/** Moving people by hand: where the held cards are, then where they are let go, as points of the drawing. */
export type CardMoves = {
  /** The people chosen to move together: holding one brings them all. */
  chosenIds: ReadonlySet<EntityId>
  /** Whether a press chooses someone instead of opening their sheet. */
  isChoosing: boolean
  /** Who is whose child: a held card is centred among its family. */
  lineage: FamilyLineage
  /** Everyone standing elsewhere than recorded: those in the hand, and whoever slid aside. */
  movedIds: ReadonlySet<EntityId>
  onChoose: (personIds: ReadonlySet<EntityId>) => void
  onDrop: (points: CardPoints) => void
  onHold: (points: CardPoints) => void
  onToggle: (personId: EntityId) => void
}

/** Pixels a resting finger or mouse may tremble before it is panning the tree instead. */
const PRESS_SLACK = 10
/** How long a press rests on a card before the card comes along with it. */
const HOLD_MS = 280
/** How far one press of an arrow moves a card, in the drawing. */
const KEYBOARD_STEP = 16
/** How quickly a held card closes in on the place that pulls it: two thirds of the way in this long. */
const PULL_MS = 35

const NOBODY: ReadonlySet<EntityId> = new Set()

const STEPS = {
  down: { x: 0, y: KEYBOARD_STEP },
  left: { x: -KEYBOARD_STEP, y: 0 },
  right: { x: KEYBOARD_STEP, y: 0 },
  up: { x: 0, y: -KEYBOARD_STEP }
} as const

/** Everyone coming along with a card, as far from it as they stood. */
const pointsAlong = (
  card: TreeCard,
  point: TreePoint,
  coming: readonly TreeCard[]
): CardPoints =>
  new Map(
    coming.map(({ personId, x, y }) => [
      personId,
      { x: x + point.x - card.x, y: y + point.y - card.y }
    ])
  )

/**
 * Drags a person's card with a press that first rests on it, so that
 * panning the tree from a card never moves anyone, or with Shift and the
 * arrows; the others chosen along with them follow. `moves` is `null` when
 * nobody may be moved. The handlers go on the canvas, in the capture phase.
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
  const [heldIds, setHeldIds] = useState(NOBODY)
  const [guides, setGuides] = useState<SnapGuides>(NO_GUIDES)
  /** Letting go of a card, or of a tree panned from a card, is a press to the browser: no sheet opens. */
  const hasJustMoved = useRef(false)
  const pressedAt = useRef<TreePoint | null>(null)
  const byKeyboard = useRef<{
    card: TreeCard
    coming: readonly TreeCard[]
    point: TreePoint
  } | null>(null)

  /** Whoever comes along with a card: everyone chosen when it is one of them, else its person alone. */
  const comingWith = (card: TreeCard): readonly TreeCard[] =>
    moves?.chosenIds.has(card.personId) === true
      ? cards.filter(
          ({ isRepeated, personId }) =>
            !isRepeated && moves.chosenIds.has(personId)
        )
      : [card]
  const hold = useEffectEvent((points: CardPoints) => moves?.onHold(points))
  const drop = useEffectEvent((points: CardPoints) => moves?.onDrop(points))
  const scale = useEffectEvent(scaleNow)

  /** The press to follow, set by the canvas and listened to on the window until it ends. */
  const [press, setPress] = useState<{
    card: TreeCard
    /** Everyone coming along, the card itself included, where they stood at the press. */
    coming: readonly TreeCard[]
    element: Element
    isTouch: boolean
    pointerId: number
    /** Worked out from where everyone stood at the press: someone sliding aside would never be reached to be stuck to. */
    snap: CardSnap
    x: number
    y: number
  } | null>(null)

  useEffect(() => {
    if (press === null) return
    const { card, coming, element, isTouch, pointerId, snap } = press
    let isHeld = false
    /** Where the hand brings the card, before anything pulls it; `null` until it moves. */
    let handPoint: TreePoint | null = null
    let pull: TreePoint = { x: 0, y: 0 }
    let frame = 0
    let drawnAt = 0
    const drawHeld = (now: number) => {
      frame = 0
      if (handPoint === null) return
      const { guides, point } = snap(handPoint)
      const share = prefersReducedMotion()
        ? 1
        : 1 - Math.exp(-Math.max(0, now - drawnAt) / PULL_MS)
      drawnAt = now
      const left = {
        x: (point.x - handPoint.x - pull.x) * (1 - share),
        y: (point.y - handPoint.y - pull.y) * (1 - share)
      }
      const isThere = Math.hypot(left.x, left.y) < 0.5
      const shown = isThere
        ? point
        : { x: point.x - left.x, y: point.y - left.y }
      pull = { x: shown.x - handPoint.x, y: shown.y - handPoint.y }
      setGuides(guides)
      hold(pointsAlong(card, shown, coming))
      if (!isThere) frame = requestAnimationFrame(drawHeld)
    }
    const lift = () => {
      isHeld = true
      hasJustMoved.current = true
      setHeldIds(new Set(coming.map(({ personId }) => personId)))
    }
    const waiting = setTimeout(lift, HOLD_MS)
    const end = () => {
      cancelAnimationFrame(frame)
      setPress(null)
      setHeldIds(NOBODY)
      setGuides(NO_GUIDES)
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
      handPoint = {
        x: card.x + (event.clientX - press.x) / scale(),
        y: card.y + (event.clientY - press.y) / scale()
      }
      if (frame !== 0) return
      drawnAt = performance.now()
      frame = requestAnimationFrame(drawHeld)
    }
    const letGo = (event: PointerEvent) => {
      if (event.pointerId !== pointerId) return
      if (handPoint !== null)
        drop(pointsAlong(card, snap(handPoint).point, coming))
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
      cancelAnimationFrame(frame)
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
    setHeldIds(NOBODY)
    moves?.onDrop(pointsAlong(moving.card, moving.point, moving.coming))
  }

  return {
    guides,
    handlers: {
      onBlurCapture: letGoOfKeyboard,
      onKeyDownCapture: (event: React.KeyboardEvent) => {
        hasJustMoved.current = false
        const direction = event.shiftKey ? arrowDirectionOf(event.key) : null
        const card = personCardAt(event.target)
        if (moves === null || direction === null || card === null) return
        event.preventDefault()
        event.stopPropagation()
        const moving = byKeyboard.current ?? {
          card,
          coming: comingWith(card),
          point: card
        }
        const step = STEPS[direction]
        const point = { x: moving.point.x + step.x, y: moving.point.y + step.y }
        byKeyboard.current = { ...moving, point }
        setHeldIds(new Set(moving.coming.map(({ personId }) => personId)))
        moves.onHold(pointsAlong(moving.card, point, moving.coming))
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
        const coming = comingWith(card)
        const comingIds = new Set(coming.map(({ personId }) => personId))
        setPress({
          card,
          coming,
          element: event.target,
          isTouch: event.pointerType === 'touch',
          pointerId: event.pointerId,
          snap: cardSnap({
            card,
            cardHeight,
            cards,
            comingIds,
            lineage: moves.lineage
          }),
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
    heldIds
  }
}

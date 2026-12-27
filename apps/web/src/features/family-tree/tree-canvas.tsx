import { classNames } from '@adrienlcp/react'
import type React from 'react'
import {
  useEffect,
  useEffectEvent,
  useId,
  useLayoutEffect,
  useRef,
  useState
} from 'react'
import {
  type ReactZoomPanPinchRef,
  TransformComponent,
  TransformWrapper
} from 'react-zoom-pan-pinch'

import type { EntityId } from '@arbor/protocol/entity-id'
import type { Person } from '@arbor/protocol/person'

import type { KinPath } from '@arbor/core/kinship/kinship'
import type { TreeCard } from '@arbor/core/tree-layout/tree-layout'
import { CARD_HEIGHT, CARD_WIDTH } from '@arbor/core/tree-layout/tree-metrics'

import { ChoosingFrame } from '@/features/arrange-tree/choosing-frame'
import {
  type CardMoves,
  useCardDrag
} from '@/features/arrange-tree/use-card-drag'
import { Button } from '@/presentation/components/button'
import {
  FitIcon,
  RecenterIcon,
  ZoomInIcon,
  ZoomOutIcon
} from '@/presentation/components/icons'
import {
  FOLDED_BAR_SCREEN,
  SHORT_SCREEN
} from '@/presentation/components/phone-screen'
import { useMediaQuery } from '@/presentation/components/use-media-query'
import { WithTooltip } from '@/presentation/components/with-tooltip'
import { useTranslate } from '@/presentation/i18n/i18n-context'

import { DockedTools } from './docked-tools'
import { type Box, fitView } from './fit-view'
import { GenerationRails } from './generation-rails'
import { arrowDirectionOf, nearestCardToward } from './nearest-card'
import { placementOf } from './scene-placement'
import { INWARD_SIDES, type ToolsDock } from './tools-dock'
import { TreePlane } from './tree-plane'
import type { TreeScene } from './tree-scene'
import { SHORTCUT_KEYS } from './tree-shortcut'
import { cardBoxOf, keepTreeInSight, treeBoxOf } from './tree-sight'
import { useTreeShortcuts } from './use-tree-shortcuts'
import { useWheelZoom } from './use-wheel-zoom'
import { boxOfBand, visibleBandOf } from './visible-band'

import './tree-canvas.sass'

/** The smallest a sticker gets on screen, in pixels: still a mark in its generation's ink, so a large family seen whole keeps its shape. */
const MIN_STICKER_HEIGHT_ON_SCREEN = 6
/** The farthest a large tree zooms out; a smaller one stops once it fits whole in sight. */
const MIN_SCALE = MIN_STICKER_HEIGHT_ON_SCREEN / CARD_HEIGHT
const MAX_SCALE = 2
/** The stickers at their own size: the scale the canvas opens at, whatever it was left at. */
const ARRIVAL_SCALE = 1
/** Paper kept around a lit path when it is fitted on screen: room for the canvas's tools. */
const LIT_PATH_MARGIN = 112
/** Paper kept above and below the open person's sticker when a bottom sheet leaves little of the tree in sight: room for the bookmark ribbon. */
const BAND_MARGIN = 16
/** How long the canvas glides to the person the keyboard moved to. */
const GLIDE_MS = 200

const NOBODY: ReadonlySet<EntityId> = new Set()

const boxOnCanvas = (canvas: DOMRect, element: DOMRect): Box => ({
  bottom: element.bottom - canvas.top,
  left: element.left - canvas.left,
  right: element.right - canvas.left,
  top: element.top - canvas.top
})

/** The key of the focus person's own card: the first one drawn for them, not a repeat. */
const focusKeyIn = (scene: TreeScene, focusId: EntityId): string | null =>
  scene.layout.cards.find(
    (card) => card.personId === focusId && !card.isRepeated
  )?.key ?? null

type TreeCanvasProps = {
  /** Whether the stickers carry the photos, or only show them beside themselves under the pointer. */
  arePhotosShown: boolean
  focusId: EntityId
  /** Names the canvas for a screen reader: "The tree, around Pierre Morel". */
  label: string
  /** A kinship path to trace and fit on screen; `null` to centre on the focus person. */
  litPath: KinPath | null
  /** The tree's add button, heading its zoom buttons. */
  addTool?: React.ReactNode
  /** Whether cards are on their way back to where they stood, a change taken back. */
  isGliding?: boolean
  /** Lets the tools be moved to another edge; `null` where the screen decides their place. */
  onDockTools: ((dock: ToolsDock) => void) | null
  onPressPerson: (personId: EntityId) => void
  /** The person whose sheet is open, marked on their sticker; `null` when no sheet is. */
  openPersonId: EntityId | null
  /** People whose sticker carries the amber tag: one of their dates looks wrong. */
  peopleToCheck: ReadonlySet<EntityId>
  persons: ReadonlyMap<EntityId, Person>
  scene: TreeScene
  today: Temporal.PlainDate
  toolsDock: ToolsDock
  /** The share of the window's height a bottom sheet hides, so the focus person is centred in what stays in sight. */
  coveredBottomShare?: number
  /** The people hidden while choosing who to show: a press toggles a card instead of opening it. `null` outside that mode. */
  hiddenWhileChoosing?: ReadonlySet<EntityId> | null
  /** Whether people stand where the family put them: the view then stays still while they move. */
  isArranged?: boolean
  /** Lets people be moved about; `null` when they may not. */
  moves?: CardMoves | null
  /** How much of the canvas's right an open sheet covers, in pixels. */
  sideSheetWidth?: number
  /** Someone the search found, their sheet opening: the canvas closes in on them, at the stickers' own size at least. */
  sought?: { personId: EntityId } | null
  /** The whole-family view the canvas opens on with every card fitted in sight, never past the stickers' own size, unless a sheet is open; `null` opens on the focus person. Switching to another such view fits the tree again. */
  wholeTreeView?: string | null
}

/** The tree on a canvas to pan, pinch and zoom, and to walk through person by person with the arrow keys. */
export const TreeCanvas: React.FC<TreeCanvasProps> = ({
  addTool,
  arePhotosShown,
  coveredBottomShare = 0,
  focusId,
  hiddenWhileChoosing = null,
  isArranged = false,
  isGliding = false,
  label,
  litPath,
  moves = null,
  onDockTools,
  onPressPerson,
  openPersonId,
  peopleToCheck,
  persons,
  scene,
  sideSheetWidth = 0,
  sought = null,
  today,
  toolsDock,
  wholeTreeView = null
}) => {
  /** A phone held upright lays the tools in one row under the canvas. */
  const isToolbarRow = useMediaQuery(FOLDED_BAR_SCREEN)
  /** A phone held sideways, too short for a column, lays them in one row over the canvas's top. */
  const isTopRow = useMediaQuery(SHORT_SCREEN) && !isToolbarRow
  const isToolsRow = isToolbarRow || isTopRow
  const tooltipPlacement = isTopRow
    ? 'bottom'
    : isToolbarRow
      ? 'top'
      : INWARD_SIDES[toolsDock.edge]
  const translate = useTranslate()
  const instructionsId = useId()
  const viewport = useRef<ReactZoomPanPinchRef>(null)
  const cardElements = useRef(new Map<string, HTMLElement>())
  const rails = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLElement>(null)
  const zoomTools = useRef<HTMLDivElement>(null)
  const [activeKey, setActiveKey] = useState<string | null>(null)
  const [minScale, setMinScale] = useState(MIN_SCALE)
  /** Whether the visitor panned or zoomed since the canvas last centred itself: from then on a resize leaves the view where they put it. */
  const hasVisitorMoved = useRef(false)
  /** Whether the canvas still shows every card, as fitted: another layout is then fitted too, rather than kept where the visitor was looking. */
  const isShowingEveryone = useRef(false)
  const centred = useRef<{
    bottomShare: number
    focusId: EntityId
    isArranged: boolean
    placement: string
    scene: TreeScene
    wholeTreeView: string | null
  } | null>(null)

  const focusKey = focusKeyIn(scene, focusId)
  const currentKey = scene.layout.cards.some((card) => card.key === activeKey)
    ? activeKey
    : focusKey

  /** What floats over the paper of a phone held sideways, measured on the canvas: the tools' row. */
  const overlaysOn = (canvas: DOMRect): Box[] =>
    isTopRow && zoomTools.current !== null
      ? [boxOnCanvas(canvas, zoomTools.current.getBoundingClientRect())]
      : []

  const centreOn = (
    key: string | null,
    animationMs: number,
    {
      bottomShare = coveredBottomShare,
      coveredRight = 0,
      scale
    }: { bottomShare?: number; coveredRight?: number; scale?: number } = {}
  ) => {
    isShowingEveryone.current = false
    const element = key === null ? undefined : cardElements.current.get(key)
    const controls = viewport.current
    const wrapper = controls?.instance.wrapperComponent
    if (element === undefined || controls == null || wrapper == null) return
    const canvasBox = wrapper.getBoundingClientRect()
    const band = visibleBandOf({
      canvas: canvasBox,
      coveredBottomShare: bottomShare,
      windowHeight: window.innerHeight
    })
    const sticker = key === null ? null : cardBoxOf(scene, key)
    if (isTopRow && sticker !== null) {
      const fitted = fitView({
        content: sticker,
        margin: BAND_MARGIN,
        maxScale: scale ?? controls.state.scale,
        minScale: MIN_SCALE,
        overlays: overlaysOn(canvasBox),
        view: {
          ...boxOfBand(canvasBox, band),
          right: canvasBox.width - coveredRight
        }
      })
      void controls.setTransform(fitted.x, fitted.y, fitted.scale, animationMs)
      return
    }
    const fittingScale =
      bottomShare === 0
        ? Number.POSITIVE_INFINITY
        : band.height / (scene.layout.cardHeight + 2 * BAND_MARGIN)
    void controls.zoomToElement(
      element,
      {
        offsetX: -coveredRight / 2,
        offsetY: band.centreOffset,
        scale: Math.min(scale ?? controls.state.scale, fittingScale)
      },
      animationMs
    )
  }

  /** Fits the lit path on screen, never closer than the stickers' own size. */
  const showLitPath = (placed: TreeScene): boolean => {
    const controls = viewport.current
    const wrapper = controls?.instance.wrapperComponent
    if (litPath === null || controls == null || wrapper == null) return false
    const litIds = new Set(litPath)
    const litCards = placed.layout.cards.filter((card) =>
      litIds.has(card.personId)
    )
    if (litCards.length === 0) return false

    const left = Math.min(...litCards.map(({ x }) => x)) - placed.origin.x
    const top = Math.min(...litCards.map(({ y }) => y)) - placed.origin.y
    const right =
      Math.max(...litCards.map(({ x }) => x + CARD_WIDTH)) - placed.origin.x
    const bottom =
      Math.max(...litCards.map(({ y }) => y + placed.layout.cardHeight)) -
      placed.origin.y
    const scale = Math.min(
      1,
      wrapper.clientWidth / (right - left + 2 * LIT_PATH_MARGIN),
      wrapper.clientHeight / (bottom - top + 2 * LIT_PATH_MARGIN)
    )
    void controls.setTransform(
      wrapper.clientWidth / 2 - ((left + right) / 2) * scale,
      wrapper.clientHeight / 2 - ((top + bottom) / 2) * scale,
      scale,
      0
    )
    return true
  }

  /** Where every card fits in the part of the canvas left in sight by the generation rails, the zoom tools and a phone's sheet. */
  const wholeTreeFit = (maxScale: number) => {
    const wrapper = viewport.current?.instance.wrapperComponent
    const tree = treeBoxOf(scene)
    if (wrapper == null || tree === null) return null

    const canvas = wrapper.getBoundingClientRect()
    const sight = boxOfBand(
      canvas,
      visibleBandOf({
        canvas,
        coveredBottomShare,
        windowHeight: window.innerHeight
      })
    )
    // A bar of tools hides the strip along its edge; a phone's row over its top leaves the tree the column beside it or the band under it; a phone's toolbar lies under the canvas and hides nothing.
    const tools =
      isToolsRow || zoomTools.current === null
        ? null
        : {
            box: boxOnCanvas(canvas, zoomTools.current.getBoundingClientRect()),
            edge: toolsDock.edge
          }
    const railsRight = Math.max(
      canvas.left,
      ...[...(rails.current?.children ?? [])].map(
        (rail) => rail.getBoundingClientRect().right
      )
    )
    return fitView({
      content: tree,
      margin: BAND_MARGIN,
      maxScale,
      minScale: MIN_SCALE,
      overlays: overlaysOn(canvas),
      view: {
        bottom:
          tools?.edge === 'bottom'
            ? Math.min(sight.bottom, tools.box.top)
            : sight.bottom,
        left: Math.max(
          railsRight - canvas.left,
          tools?.edge === 'left' ? tools.box.right : 0
        ),
        right:
          tools?.edge === 'right'
            ? Math.min(canvas.width, tools.box.left)
            : canvas.width,
        top:
          tools?.edge === 'top'
            ? Math.max(sight.top, tools.box.bottom)
            : sight.top
      }
    })
  }

  const showWholeTree = ({
    animationMs,
    maxScale
  }: {
    animationMs: number
    maxScale: number
  }) => {
    const fitted = wholeTreeFit(maxScale)
    if (fitted === null) return
    void viewport.current?.setTransform(
      fitted.x,
      fitted.y,
      fitted.scale,
      animationMs
    )
  }

  const settleMinScale = useEffectEvent(() => {
    setMinScale(
      Math.min(ARRIVAL_SCALE, wholeTreeFit(MAX_SCALE)?.scale ?? MIN_SCALE)
    )
  })

  /** Once the visitor moves the tree, it may not leave what is in sight: a tree larger than it keeps covering its middle. */
  const holdTreeInSight = (
    controls: ReactZoomPanPinchRef,
    {
      positionX,
      positionY,
      scale
    }: { positionX: number; positionY: number; scale: number }
  ) => {
    const wrapper = controls.instance.wrapperComponent
    const tree = treeBoxOf(scene)
    if (!hasVisitorMoved.current || wrapper == null || tree === null) return
    const canvas = wrapper.getBoundingClientRect()
    const kept = keepTreeInSight({
      position: { x: positionX, y: positionY },
      scale,
      sight: {
        ...boxOfBand(
          canvas,
          visibleBandOf({
            canvas,
            coveredBottomShare,
            windowHeight: window.innerHeight
          })
        ),
        right:
          canvas.width -
          (openPersonId === null && sought === null ? 0 : sideSheetWidth)
      },
      tree
    })
    if (kept.x !== positionX || kept.y !== positionY)
      void controls.setTransform(kept.x, kept.y, scale, 0)
  }

  /** A sheet open on arrival is about its person, kept in sight beside it. */
  const opensOnWholeTree = wholeTreeView !== null && openPersonId === null

  const showWholeTreeOnArrival = () => {
    showWholeTree({ animationMs: 0, maxScale: ARRIVAL_SCALE })
    isShowingEveryone.current = true
  }

  const centreOnArrival = () => {
    hasVisitorMoved.current = false
    if (showLitPath(scene)) return
    if (opensOnWholeTree) {
      showWholeTreeOnArrival()
    } else {
      centreOn(focusKey, 0, { scale: ARRIVAL_SCALE })
    }
  }

  /** Everyone moved at once, the photos or another layout coming in: whoever the visitor was looking at, the focus person in sight or else whoever is in the middle, stays where they are on screen. */
  const holdCardInSight = (before: TreeScene, after: TreeScene): boolean => {
    const controls = viewport.current
    const wrapper = controls?.instance.wrapperComponent
    if (controls == null || wrapper == null) return false
    const { positionX, positionY, scale } = controls.state
    const middleOnScreen = (
      { layout: { cardHeight }, origin }: TreeScene,
      { x, y }: TreeCard
    ) => ({
      x: positionX + (x - origin.x + CARD_WIDTH / 2) * scale,
      y: positionY + (y - origin.y + cardHeight / 2) * scale
    })
    const fromMiddle = (card: TreeCard): number => {
      const { x, y } = middleOnScreen(before, card)
      return Math.hypot(
        x - wrapper.clientWidth / 2,
        y - wrapper.clientHeight / 2
      )
    }
    const focusCard = before.layout.cards.find(({ key, ...card }) => {
      if (key !== focusKeyIn(before, focusId)) return false
      const { x, y } = middleOnScreen(before, { key, ...card })
      return (
        x > 0 && x < wrapper.clientWidth && y > 0 && y < wrapper.clientHeight
      )
    })
    const [middleCard] = before.layout.cards.toSorted(
      (first, second) => fromMiddle(first) - fromMiddle(second)
    )
    const heldCard = focusCard ?? middleCard
    const sameCard = after.layout.cards.find(({ key }) => key === heldCard?.key)
    if (heldCard === undefined || sameCard === undefined) return false
    const was = middleOnScreen(before, heldCard)
    const is = middleOnScreen(after, sameCard)
    void controls.setTransform(
      positionX + was.x - is.x,
      positionY + was.y - is.y,
      scale,
      0
    )
    return true
  }

  /** Moving someone past the drawing's edge moves its corner: everyone else stays where they are on screen. */
  const holdOrigin = (before: TreeScene, after: TreeScene) => {
    const controls = viewport.current
    if (controls === null) return
    const { positionX, positionY, scale } = controls.state
    const dx = after.origin.x - before.origin.x
    const dy = after.origin.y - before.origin.y
    if (dx === 0 && dy === 0) return
    void controls.setTransform(
      positionX + dx * scale,
      positionY + dy * scale,
      scale,
      0
    )
  }

  // A new scene jumps, inside the refocus transition, so the stickers slide from where they were to the centre; a phone's bottom sheet opening or closing glides, a computer's side sheet leaves the tree still.
  const centreOnFocusOf = useEffectEvent(
    (placed: TreeScene, bottomShare: number) => {
      const placement = placementOf(placed, focusId)
      const isNewScene = placement !== centred.current?.placement
      if (!isNewScene && bottomShare === centred.current?.bottomShare) {
        // The free layout opens on the very drawing of the tidy one: only which of the two it is has changed.
        centred.current = { ...centred.current, isArranged, wholeTreeView }
        return
      }
      const isNewWholeTreeView =
        opensOnWholeTree && wholeTreeView !== centred.current?.wholeTreeView
      const previous = centred.current
      const before = previous?.scene
      const hasNewCardHeight =
        before !== undefined &&
        before.layout.cardHeight !== placed.layout.cardHeight
      centred.current = {
        bottomShare,
        focusId,
        isArranged,
        placement,
        scene: placed,
        wholeTreeView
      }
      if (
        isArranged &&
        previous?.isArranged === true &&
        previous.focusId === focusId &&
        previous.bottomShare === bottomShare &&
        !hasNewCardHeight
      ) {
        holdOrigin(previous.scene, placed)
        return
      }
      const isAnotherLayout =
        previous !== null &&
        previous.wholeTreeView !== wholeTreeView &&
        wholeTreeView !== null &&
        // The whole family asked for from someone's own view is shown whole; its free layout keeps to them.
        (previous.wholeTreeView !== null || isArranged)
      if (
        isAnotherLayout &&
        !isShowingEveryone.current &&
        holdCardInSight(previous.scene, placed)
      ) {
        // A line of help coming in resizes the canvas: the view stays all the same.
        hasVisitorMoved.current = true
        return
      }
      if (
        hasNewCardHeight &&
        !isNewWholeTreeView &&
        hasVisitorMoved.current &&
        holdCardInSight(before, placed)
      )
        return
      hasVisitorMoved.current = false
      if (showLitPath(placed)) return
      if (isNewWholeTreeView || (hasNewCardHeight && opensOnWholeTree)) {
        showWholeTreeOnArrival()
      } else {
        // Inside a view transition the tree's picture is already taken: a glide after it would end in a jump.
        const isCarried = isNewScene || document.activeViewTransition
        centreOn(focusKeyIn(placed, focusId), isCarried ? 0 : GLIDE_MS, {
          bottomShare
        })
      }
    }
  )
  useLayoutEffect(() => {
    settleMinScale()
    centreOnFocusOf(scene, coveredBottomShare)
  }, [scene, coveredBottomShare])

  const closeInOn = useEffectEvent((personId: EntityId) => {
    const scaleNow = viewport.current?.state.scale ?? ARRIVAL_SCALE
    centreOn(
      focusKeyIn(scene, personId),
      document.activeViewTransition ? 0 : GLIDE_MS,
      {
        coveredRight: sideSheetWidth,
        scale: Math.max(scaleNow, ARRIVAL_SCALE)
      }
    )
    hasVisitorMoved.current = true
  })
  useLayoutEffect(() => {
    if (sought !== null) closeInOn(sought.personId)
  }, [sought])

  // The canvas can be measured before its stylesheet sizes it: until the visitor moves, a new size centres it again.
  const centreAfterResize = useEffectEvent(() => {
    if (!hasVisitorMoved.current) centreOnArrival()
  })
  useEffect(() => {
    const wrapper = viewport.current?.instance.wrapperComponent
    if (wrapper == null) return
    let lastSize = ''
    const observer = new ResizeObserver(() => {
      const size = `${wrapper.clientWidth}x${wrapper.clientHeight}`
      if (size === lastSize) return
      lastSize = size
      settleMinScale()
      centreAfterResize()
    })
    observer.observe(wrapper)
    return () => observer.disconnect()
  }, [])

  /** The tools left one edge for another: a tree shown whole is fitted again in what they leave in sight. */
  const fitBesideTools = useEffectEvent(() => {
    settleMinScale()
    if (isShowingEveryone.current && !hasVisitorMoved.current)
      showWholeTree({ animationMs: GLIDE_MS, maxScale: ARRIVAL_SCALE })
  })
  const toolsEdge = toolsDock.edge
  const fittedForEdge = useRef(toolsEdge)
  useEffect(() => {
    if (fittedForEdge.current === toolsEdge) return
    let isStale = false
    // Measured once the bar and the rails stand still: their glide starts after this commit.
    const frame = requestAnimationFrame(async () => {
      const gliding = [
        ...(zoomTools.current?.getAnimations() ?? []),
        ...(rails.current?.getAnimations({ subtree: true }) ?? [])
      ]
      await Promise.allSettled(gliding.map(({ finished }) => finished))
      if (isStale) return
      fittedForEdge.current = toolsEdge
      fitBesideTools()
    })
    return () => {
      isStale = true
      cancelAnimationFrame(frame)
    }
  }, [toolsEdge])

  const noteVisitorMoved = () => {
    isShowingEveryone.current = false
    hasVisitorMoved.current = true
  }

  useWheelZoom({
    maxScale: MAX_SCALE,
    minScale,
    onZoom: noteVisitorMoved,
    viewport
  })

  const zoomIn = () => {
    noteVisitorMoved()
    void viewport.current?.zoomIn()
  }

  const zoomOut = () => {
    noteVisitorMoved()
    void viewport.current?.zoomOut()
  }

  const fitWholeTree = () => {
    noteVisitorMoved()
    showWholeTree({ animationMs: GLIDE_MS, maxScale: MAX_SCALE })
  }

  useTreeShortcuts({ fit: fitWholeTree, zoomIn, zoomOut })

  const registerCard = (key: string, element: HTMLElement | null) => {
    if (element === null) {
      cardElements.current.delete(key)
    } else {
      cardElements.current.set(key, element)
    }
  }

  const walkWithArrows = (from: TreeCard, key: string): boolean => {
    const direction = arrowDirectionOf(key)
    if (direction === null) return false

    const next = nearestCardToward({
      cards: scene.layout.cards,
      direction,
      from
    })
    if (next !== null) {
      setActiveKey(next.key)
      cardElements.current.get(next.key)?.focus()
      centreOn(next.key, GLIDE_MS)
    }
    return true
  }

  const drag = useCardDrag({
    cardHeight: scene.layout.cardHeight,
    cardOfElement: (element) =>
      scene.layout.cards.find(
        ({ key }) => cardElements.current.get(key) === element
      ),
    cards: scene.layout.cards,
    moves:
      moves === null
        ? null
        : {
            ...moves,
            onHold: (points) => {
              noteVisitorMoved()
              moves.onHold(points)
            }
          },
    scaleNow: () => viewport.current?.state.scale ?? 1
  })

  const stickersOnCanvas = () =>
    scene.layout.cards.flatMap(({ isRepeated, key, personId }) => {
      const element = cardElements.current.get(key)
      return isRepeated || element === undefined ? [] : [{ element, personId }]
    })

  const pressPerson = (card: TreeCard, isAdding: boolean) => {
    if (drag.hasJustMoved()) return
    if (moves !== null && (moves.isChoosing || isAdding)) {
      moves.onToggle(card.personId)
      return
    }
    if (hiddenWhileChoosing !== null) {
      onPressPerson(card.personId)
      return
    }
    setActiveKey(null)
    onPressPerson(card.personId)
    if (card.personId === focusId) centreOn(focusKey, GLIDE_MS)
  }

  /** A sticker is a button, which keeps its presses to itself: the canvas would never pan from one. Panning also keeps the focus from following the press, and a search field left with it would keep Ctrl+Z. */
  const startPanning = ({ nativeEvent, target }: React.MouseEvent) => {
    if (!(target instanceof Element)) return
    const button = target.closest('button')
    if (button === null) {
      if (document.activeElement instanceof HTMLElement)
        document.activeElement.blur()
    } else if (button.matches('.tree-card')) {
      viewport.current?.instance.onPanningStart(nativeEvent)
      button.focus({ preventScroll: true })
    }
  }

  return (
    <section
      aria-label={label}
      className={classNames(
        'tree-canvas',
        (hiddenWhileChoosing !== null || moves?.isChoosing) && 'is-choosing'
      )}
      onMouseDownCapture={startPanning}
      ref={canvas}
      {...drag.handlers}
    >
      <TransformWrapper
        doubleClick={{ disabled: true }}
        limitToBounds={false}
        maxScale={MAX_SCALE}
        minScale={minScale}
        onInit={centreOnArrival}
        onPanningStart={noteVisitorMoved}
        onPinchStart={noteVisitorMoved}
        onTransform={(controls, state) => {
          rails.current?.style.setProperty('--pan-y', `${state.positionY}px`)
          rails.current?.style.setProperty('--zoom', String(state.scale))
          canvas.current?.style.setProperty('--zoom', String(state.scale))
          holdTreeInSight(controls, state)
        }}
        onZoomStart={noteVisitorMoved}
        ref={viewport}
        wheel={{ disabled: true }}
      >
        <TransformComponent wrapperClass='tree-viewport'>
          <TreePlane
            activeKey={currentKey}
            arePhotosShown={arePhotosShown}
            chosenToMove={moves?.isChoosing ? moves.chosenIds : null}
            focusId={focusId}
            guides={drag.guides}
            heldIds={drag.heldIds}
            hiddenWhileChoosing={hiddenWhileChoosing}
            instructionsId={instructionsId}
            isGliding={isGliding}
            isMovable={moves !== null}
            litPath={litPath}
            movedIds={moves?.movedIds ?? NOBODY}
            onArrowKey={walkWithArrows}
            onFocusCard={(card) => setActiveKey(card.key)}
            onPressPerson={pressPerson}
            openPersonId={openPersonId}
            peopleToCheck={peopleToCheck}
            persons={persons}
            registerCard={registerCard}
            scene={scene}
            today={today}
          />
        </TransformComponent>
        {scene.hasGenerationBands ? (
          <GenerationRails ref={rails} scene={scene} />
        ) : null}
        <p className='tree-instructions' id={instructionsId}>
          {translate('tree.instructions')}
        </p>
        <DockedTools
          bar={zoomTools}
          dock={toolsDock}
          label={translate('tree.zoom.label')}
          onDock={onDockTools}
          pinnedOrientation={isToolsRow ? 'horizontal' : 'vertical'}
        >
          {addTool}
          <WithTooltip
            label={translate('tree.zoom.in')}
            placement={tooltipPlacement}
            shortcut={SHORTCUT_KEYS.zoomIn}
          >
            <Button
              aria-label={translate('tree.zoom.in')}
              onPress={zoomIn}
              variant='quiet'
            >
              <ZoomInIcon aria-hidden='true' />
            </Button>
          </WithTooltip>
          <WithTooltip
            label={translate('tree.zoom.out')}
            placement={tooltipPlacement}
            shortcut={SHORTCUT_KEYS.zoomOut}
          >
            <Button
              aria-label={translate('tree.zoom.out')}
              onPress={zoomOut}
              variant='quiet'
            >
              <ZoomOutIcon aria-hidden='true' />
            </Button>
          </WithTooltip>
          <WithTooltip
            label={translate('tree.zoom.recentre')}
            placement={tooltipPlacement}
          >
            <Button
              aria-label={translate('tree.zoom.recentre')}
              onPress={() => centreOn(focusKey, GLIDE_MS)}
              variant='quiet'
            >
              <RecenterIcon aria-hidden='true' />
            </Button>
          </WithTooltip>
          <WithTooltip
            label={translate('tree.zoom.fit')}
            placement={tooltipPlacement}
            shortcut={SHORTCUT_KEYS.fit}
          >
            <Button
              aria-label={translate('tree.zoom.fit')}
              onPress={fitWholeTree}
              variant='quiet'
            >
              <FitIcon aria-hidden='true' />
            </Button>
          </WithTooltip>
        </DockedTools>
      </TransformWrapper>
      {moves === null ? null : (
        <ChoosingFrame
          canvas={canvas}
          chosenIds={moves.chosenIds}
          isChoosing={moves.isChoosing}
          onChoose={moves.onChoose}
          stickers={stickersOnCanvas}
        />
      )}
    </section>
  )
}

import { classNames } from '@adrienlcp/react'
import type React from 'react'
import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'

import { Button } from '@/presentation/components/button'
import { GripIcon } from '@/presentation/components/icons'
import { Toolbar } from '@/presentation/components/toolbar'
import { WithTooltip } from '@/presentation/components/with-tooltip'
import { useTranslate } from '@/presentation/i18n/i18n-context'

import { glideTools } from './glide-tools'
import {
  alongEdge,
  type DockEdge,
  dockAnchor,
  INWARD_SIDES,
  isRowEdge,
  NEXT_EDGES,
  pullingEdge,
  type ToolsDock
} from './tools-dock'

import './docked-tools.sass'

/** How far the grip is pulled before a press becomes a drag. */
const PRESS_SLACK = 4

type DockedToolsProps = {
  bar: React.RefObject<HTMLDivElement | null>
  children: React.ReactNode
  dock: ToolsDock
  label: string
  /** Lets the bar be moved to another edge; `null` pins it where the screen wants it. */
  onDock: ((dock: ToolsDock) => void) | null
  /** Which way a pinned bar runs. */
  pinnedOrientation: 'horizontal' | 'vertical'
}

/** The canvas's tools in one bar, carried by its grip from one edge to another: along the top and the bottom it lies down, along the sides it stands. Pressing the grip sends it to the next edge. */
export const DockedTools: React.FC<DockedToolsProps> = ({
  bar,
  children,
  dock,
  label,
  onDock,
  pinnedOrientation
}) => {
  const translate = useTranslate()
  /** The edge the bar in the hand turns for; `null` once let go. */
  const [heldFor, setHeldFor] = useState<DockEdge | null>(null)
  const wasDragged = useRef(false)
  const edge = heldFor ?? dock.edge
  const isRow =
    onDock === null ? pinnedOrientation === 'horizontal' : isRowEdge(edge)
  const anchor = dockAnchor(dock)

  const startDragging = (event: React.PointerEvent) => {
    wasDragged.current = false
    const tools = bar.current
    const canvas = tools?.offsetParent
    if (
      onDock === null ||
      tools === null ||
      canvas == null ||
      event.button !== 0 ||
      !event.isPrimary ||
      !(event.target instanceof Element) ||
      event.target.closest('.tools-grip') === null
    )
      return

    const { clientX, clientY, pointerId } = event
    const pressed = tools.getBoundingClientRect()
    let grab = { x: clientX - pressed.left, y: clientY - pressed.top }
    let turnedFor = dock.edge
    const listening = new AbortController()

    const pointOnCanvas = (move: PointerEvent) => {
      const { height, left, top, width } = canvas.getBoundingClientRect()
      return {
        point: {
          x: Math.min(width, Math.max(0, move.clientX - left)),
          y: Math.min(height, Math.max(0, move.clientY - top))
        },
        size: { height, width }
      }
    }
    const follow = (move: PointerEvent) => {
      if (move.pointerId !== pointerId) return
      const travelled = Math.hypot(
        move.clientX - clientX,
        move.clientY - clientY
      )
      if (!wasDragged.current && travelled <= PRESS_SLACK) return
      const { point, size } = pointOnCanvas(move)
      const next = pullingEdge({ current: turnedFor, point, size })
      const place = () => {
        tools.style.left = `${point.x - grab.x}px`
        tools.style.top = `${point.y - grab.y}px`
      }
      if (wasDragged.current && next === turnedFor) {
        place()
        return
      }
      wasDragged.current = true
      if (isRowEdge(next) !== isRowEdge(turnedFor))
        grab = { x: grab.y, y: grab.x }
      turnedFor = next
      glideTools(tools, () => {
        flushSync(() => setHeldFor(next))
        place()
      })
    }
    const letGo = (end: PointerEvent) => {
      if (end.pointerId !== pointerId) return
      listening.abort()
      if (!wasDragged.current) return
      const { point, size } = pointOnCanvas(end)
      const along = isRowEdge(turnedFor)
        ? alongEdge({
            edgeLength: size.width,
            length: tools.offsetWidth,
            start: point.x - grab.x
          })
        : alongEdge({
            edgeLength: size.height,
            length: tools.offsetHeight,
            start: point.y - grab.y
          })
      glideTools(tools, () => {
        flushSync(() => {
          setHeldFor(null)
          onDock({ along, edge: turnedFor })
        })
        tools.style.left = ''
        tools.style.top = ''
      })
    }
    const { signal } = listening
    window.addEventListener('pointermove', follow, { signal })
    window.addEventListener('pointerup', letGo, { signal })
    window.addEventListener('pointercancel', letGo, { signal })
  }

  const sendToNextEdge = () => {
    const tools = bar.current
    if (tools === null || onDock === null) return
    glideTools(tools, () =>
      flushSync(() => onDock({ ...dock, edge: NEXT_EDGES[dock.edge] }))
    )
  }

  return (
    <Toolbar
      aria-label={label}
      className={classNames('tree-zoom', heldFor !== null && 'is-held')}
      onPointerDownCapture={startDragging}
      orientation={isRow ? 'horizontal' : 'vertical'}
      ref={bar}
      style={{ '--dock-x': anchor.x, '--dock-y': anchor.y }}
    >
      {onDock === null ? null : (
        <WithTooltip
          label={translate('tree.zoom.dock')}
          placement={INWARD_SIDES[edge]}
        >
          <Button
            aria-label={translate('tree.zoom.dock')}
            className='tools-grip'
            onPress={({ pointerType }) => {
              // Letting go of the bar is a press to the browser.
              if (pointerType !== 'keyboard' && wasDragged.current) return
              sendToNextEdge()
            }}
            variant='quiet'
          >
            <GripIcon aria-hidden='true' />
          </Button>
        </WithTooltip>
      )}
      {children}
    </Toolbar>
  )
}

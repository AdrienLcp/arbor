import type React from 'react'
import { useEffect, useEffectEvent } from 'react'
import type { ReactZoomPanPinchRef } from 'react-zoom-pan-pinch'

import { wheelZoomFactor, zoomedAround } from './wheel-zoom'

/** How fast the scale catches up with the wheel: two thirds of the way in this time. */
const CATCH_UP_MS = 60
/** Closer than this to the scale asked for, the zoom has arrived. */
const ARRIVED = 0.002

type WheelZoom = {
  maxScale: number
  minScale: number
  onZoom: () => void
  viewport: React.RefObject<ReactZoomPanPinchRef | null>
}

/** Zooms the canvas under the pointer as the wheel turns, by the same proportion at every scale and gliding from one notch to the next; the library's own wheel adds a fixed step, which jumps on a tree seen from afar. */
export const useWheelZoom = ({
  maxScale,
  minScale,
  onZoom,
  viewport
}: WheelZoom): void => {
  const withinBounds = useEffectEvent((scale: number) =>
    Math.min(maxScale, Math.max(minScale, scale))
  )
  const noteZoom = useEffectEvent(onZoom)

  useEffect(() => {
    const wrapper = viewport.current?.instance.wrapperComponent
    if (wrapper == null) return
    let goal: { point: { x: number; y: number }; scale: number } | null = null
    let frame = 0
    let lastTime = 0

    const glide = (time: number) => {
      const controls = viewport.current
      if (goal === null || controls === null) return
      const { positionX, positionY, scale } = controls.state
      const elapsed = Math.max(0, time - lastTime)
      lastTime = time
      const hasArrived =
        Math.abs(goal.scale / scale - 1) < ARRIVED ||
        window.matchMedia('(prefers-reduced-motion: reduce)').matches
      const next = hasArrived
        ? goal.scale
        : scale * (goal.scale / scale) ** (1 - Math.exp(-elapsed / CATCH_UP_MS))
      const { x, y } = zoomedAround({
        from: scale,
        point: goal.point,
        position: { x: positionX, y: positionY },
        to: next
      })
      void controls.setTransform(x, y, next, 0)
      if (hasArrived) {
        goal = null
      } else {
        frame = requestAnimationFrame(glide)
      }
    }
    const turn = (event: WheelEvent) => {
      event.preventDefault()
      const controls = viewport.current
      if (controls === null) return
      noteZoom()
      const box = wrapper.getBoundingClientRect()
      const isGliding = goal !== null
      goal = {
        point: { x: event.clientX - box.left, y: event.clientY - box.top },
        scale: withinBounds(
          (goal?.scale ?? controls.state.scale) * wheelZoomFactor(event)
        )
      }
      if (isGliding) return
      lastTime = performance.now()
      frame = requestAnimationFrame(glide)
    }
    const stop = () => {
      goal = null
      cancelAnimationFrame(frame)
    }

    wrapper.addEventListener('wheel', turn, { passive: false })
    wrapper.addEventListener('pointerdown', stop)
    return () => {
      stop()
      wrapper.removeEventListener('wheel', turn)
      wrapper.removeEventListener('pointerdown', stop)
    }
  }, [viewport])
}

import { prefersReducedMotion } from '@adrienlcp/browser'
import { useEffect, useRef, useState } from 'react'

import type { EntityId } from '@arbor/protocol/entity-id'
import type { PersonPlace } from '@arbor/protocol/person'

export type Places = ReadonlyMap<EntityId, PersonPlace>

const NOWHERE: Places = new Map()

/** Long enough to follow who goes where when the whole tree moves at once. */
const GLIDE_MS = 420

const easedOut = (progress: number) => 1 - (1 - progress) ** 3

const between = (from: Places, to: Places, share: number): Places =>
  new Map(
    [...to].map(([personId, { x, y }]) => {
      const start = from.get(personId) ?? { x, y }
      return [
        personId,
        {
          x: start.x + (x - start.x) * share,
          y: start.y + (y - start.y) * share
        }
      ]
    })
  )

/** Carries many people to their new places at once, place by place, so the lines drawn between them follow. */
export const useGlide = () => {
  const [places, setPlaces] = useState(NOWHERE)
  const frame = useRef(0)

  const stop = () => {
    cancelAnimationFrame(frame.current)
    setPlaces(NOWHERE)
  }
  useEffect(() => () => cancelAnimationFrame(frame.current), [])

  return {
    /** Where everyone gliding is now; empty at rest. */
    places,
    start: (from: Places, to: Places) => {
      cancelAnimationFrame(frame.current)
      if (prefersReducedMotion()) return
      const startedAt = performance.now()
      const step = (now: number) => {
        const progress = Math.max(0, now - startedAt) / GLIDE_MS
        if (progress >= 1) {
          setPlaces(NOWHERE)
          return
        }
        setPlaces(between(from, to, easedOut(progress)))
        frame.current = requestAnimationFrame(step)
      }
      setPlaces(from)
      frame.current = requestAnimationFrame(step)
    },
    stop
  }
}

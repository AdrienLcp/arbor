import { prefersReducedMotion } from '@adrienlcp/browser'

const GLIDE = {
  duration: 260,
  easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
  id: 'glide-tools'
}

const stopGliding = (element: Element) => {
  for (const animation of element.getAnimations())
    if (animation.id === GLIDE.id) animation.cancel()
}

/** Applies a change of the bar's place or direction, then glides it and each of its tools from where they were, a glide still running included. */
export const glideTools = (bar: HTMLElement, change: () => void) => {
  const barBefore = bar.getBoundingClientRect()
  const toolsBefore = [...bar.children].map((tool) => ({
    box: tool.getBoundingClientRect(),
    tool
  }))
  change()
  stopGliding(bar)
  for (const { tool } of toolsBefore) stopGliding(tool)
  const canvas = bar.offsetParent
  if (prefersReducedMotion() || canvas === null) return

  const barAfter = bar.getBoundingClientRect()
  const canvasBox = canvas.getBoundingClientRect()
  const { left, top } = getComputedStyle(bar)
  // Its own offset is a share of its size, which the glide changes: held in pixels meanwhile.
  const translate = `${barAfter.left - canvasBox.left - Number.parseFloat(left)}px ${barAfter.top - canvasBox.top - Number.parseFloat(top)}px`
  const toolsAfter = toolsBefore.map(({ box, tool }) => ({
    after: tool.getBoundingClientRect(),
    before: box,
    tool
  }))
  bar.animate(
    [
      {
        height: `${barBefore.height}px`,
        transform: `translate(${barBefore.left - barAfter.left}px, ${barBefore.top - barAfter.top}px)`,
        translate,
        width: `${barBefore.width}px`
      },
      {
        height: `${barAfter.height}px`,
        transform: 'translate(0, 0)',
        translate,
        width: `${barAfter.width}px`
      }
    ],
    GLIDE
  )
  for (const { after, before, tool } of toolsAfter) {
    const dx = before.left - barBefore.left - (after.left - barAfter.left)
    const dy = before.top - barBefore.top - (after.top - barAfter.top)
    tool.animate(
      [
        { transform: `translate(${dx}px, ${dy}px)` },
        { transform: 'translate(0, 0)' }
      ],
      GLIDE
    )
  }
}

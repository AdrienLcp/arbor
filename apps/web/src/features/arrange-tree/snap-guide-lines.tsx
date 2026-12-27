import { classNames } from '@adrienlcp/react'
import type React from 'react'
import { useState } from 'react'

import type { SnapGuide, SnapGuides } from '@arbor/core/tree-layout/card-snap'

import type { TreeScene } from '@/features/family-tree/tree-scene'

import './snap-guide-lines.sass'

/** Half the height of the marks at the ends and in the middle of a distance. */
const MARK_RISE = 5
/** Half the paper between the two ticks that say a distance equals the other. */
const TICK_APART = 3

const guidePath = ({ from, kind, to }: SnapGuide): string => {
  const line = `M${from.x} ${from.y}L${to.x} ${to.y}`
  if (kind !== 'distance') return line
  const middle = (from.x + to.x) / 2
  const marks = [from.x, middle - TICK_APART, middle + TICK_APART, to.x]
  return `${line}${marks.map((x) => `M${x} ${from.y - MARK_RISE}v${2 * MARK_RISE}`).join('')}`
}

const FadingGuides: React.FC<{ guides: readonly SnapGuide[] }> = ({
  guides
}) => {
  /** Kept once nothing holds the card any more, to fade out. */
  const [lastGuides, setLastGuides] = useState(guides)
  if (guides.length > 0 && guides !== lastGuides) setLastGuides(guides)
  return (
    <g className={classNames('snap-guides', guides.length > 0 && 'is-shown')}>
      {lastGuides.map((guide) => (
        <path
          className={classNames('snap-guide', guide.kind)}
          d={guidePath(guide)}
          key={guidePath(guide)}
        />
      ))}
    </g>
  )
}

/** The guides that say why a held card stopped where it is. */
export const SnapGuideLines: React.FC<{
  guides: SnapGuides
  scene: TreeScene
}> = ({ guides, scene }) => (
  <svg
    aria-hidden='true'
    className='snap-guide-lines'
    height={scene.height}
    width={scene.width}
  >
    <g transform={`translate(${-scene.origin.x} ${-scene.origin.y})`}>
      <FadingGuides guides={guides.across} />
      <FadingGuides guides={guides.down} />
    </g>
  </svg>
)

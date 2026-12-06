import { classNames, WaitingStatus } from '@adrienlcp/react'
import type React from 'react'
import { createContext, use } from 'react'

import './skeleton.sass'
import './text-field.sass'

/**
 * Whether the page around a skeleton took the place of its own skeleton: the
 * wait then already lasted its beat, and a part of the page still on its way
 * stands at once rather than leaving a gap where the page's skeleton showed it.
 */
export const PageCameThroughSkeleton = createContext(false)

type SkeletonProps = {
  children: React.ReactNode
  /** Lays the skeleton out as the screen or the part of it it stands for. */
  className: string
  /** The wait already lasted a beat: the skeleton stands at once, its arrival left to the view transition bringing it in. Read from `PageCameThroughSkeleton` when left out. */
  hasWaitedABeat?: boolean
  /** What is on its way, said to a screen reader once the wait lasts. */
  label: string
}

/**
 * The picture of a screen still on its way: out of reach of focus and of
 * screen readers, which hear `label` instead, and fading in only once the
 * wait outlasts a beat.
 */
export const Skeleton: React.FC<SkeletonProps> = ({
  children,
  className,
  hasWaitedABeat,
  label
}) => {
  const pageCameThroughSkeleton = use(PageCameThroughSkeleton)
  const isShownAtOnce = hasWaitedABeat ?? pageCameThroughSkeleton

  return (
    <>
      <div
        className={classNames(
          'skeleton',
          !isShownAtOnce && 'after-a-beat',
          className
        )}
        inert
      >
        {children}
      </div>
      <WaitingStatus label={label} />
    </>
  )
}

/** The numbers from 1 to `count`: one key for each block a skeleton repeats, which never move. */
export const countTo = (count: number): number[] =>
  Array.from({ length: count }, (_, index) => index + 1)

/** A block standing in for a piece of the screen; its stylesheet gives it its size. */
export const Bone: React.FC<{ className?: string }> = ({ className }) => (
  <span className={classNames('bone', className)} />
)

/** A paragraph's lines, each as tall as the text around it; the last one shorter, as a paragraph ends. */
export const BoneLines: React.FC<{ count: number }> = ({ count }) =>
  countTo(count).map((line) => (
    <span
      className={classNames(
        'bone line',
        count > 1 && line === count && 'ending'
      )}
      key={line}
    />
  ))

/** A text field still on its way: its label and its hint, already known, around the box it types into. */
export const FieldBone: React.FC<{ description?: string; label: string }> = ({
  description,
  label
}) => (
  <div className='text-field'>
    <span className='field-label'>{label}</span>
    <Bone className='field-box' />
    {description === undefined ? null : (
      <span className='field-description'>{description}</span>
    )}
  </div>
)

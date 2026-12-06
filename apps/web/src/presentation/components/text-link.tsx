import { composeClassName } from '@adrienlcp/react-aria'
import type React from 'react'
import { Link as AriaLink, type LinkProps } from 'react-aria-components'

import { useIsOnItsWayTo } from '@/infrastructure/router/navigation'

import './text-link.sass'

/** A link inside a sentence; pending while the page it opens is on its way. */
export const TextLink: React.FC<LinkProps> = ({ className, ...props }) => {
  const isOnItsWay = useIsOnItsWayTo(props.href)

  return (
    <AriaLink
      {...props}
      className={composeClassName(className, 'text-link')}
      data-pending={isOnItsWay || undefined}
    />
  )
}

import { composeClassName } from '@adrienlcp/react-aria'
import type React from 'react'
import { Link as AriaLink, type LinkProps } from 'react-aria-components'

import { useIsOnItsWayTo } from '@/infrastructure/router/navigation'

import type { ButtonVariant } from './button-variant'

import './button.sass'

export type ButtonLinkProps = LinkProps & {
  /** Stretches the link to the width of its container. */
  isBlock?: boolean
  variant?: ButtonVariant
}

/** A link that moves to another page, drawn as a button; pending while the page it opens is on its way. */
export const ButtonLink: React.FC<ButtonLinkProps> = ({
  className,
  isBlock = false,
  variant = 'primary',
  ...props
}) => {
  const isOnItsWay = useIsOnItsWayTo(props.href)

  return (
    <AriaLink
      {...props}
      className={composeClassName(
        className,
        'button',
        variant,
        isBlock && 'block'
      )}
      data-pending={isOnItsWay || undefined}
    />
  )
}

import type React from 'react'
import { useState } from 'react'
import {
  Tooltip as AriaTooltip,
  type TooltipProps as AriaTooltipProps,
  TooltipTrigger
} from 'react-aria-components'

import './with-tooltip.sass'

/** How long the pointer rests on a button before its name shows: long enough not to flicker across a toolbar. */
const OPEN_DELAY_MS = 500

export type WithTooltipProps = {
  /** A react-aria button, or a field with `isField`: the one thing the tooltip names. */
  children: React.ReactElement
  /** Shows on hover only: over a field being typed in, it would hide what the field suggests. */
  isField?: boolean
  /** The button's name, the same words as its `aria-label`. */
  label: string
  placement?: AriaTooltipProps['placement']
  /** The key that does the same as the button, in brackets after its name. */
  shortcut?: string
}

/**
 * Names an icon-only button on hover and keyboard focus. A touch never shows it,
 * so a button whose meaning a touch screen needs keeps its word on screen instead.
 */
export const WithTooltip: React.FC<WithTooltipProps> = ({
  children,
  isField = false,
  label,
  placement = 'top',
  shortcut
}) => {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <TooltipTrigger
      closeDelay={0}
      delay={OPEN_DELAY_MS}
      isOpen={isOpen}
      onOpenChange={(opens) =>
        setIsOpen(
          opens &&
            !(isField && document.activeElement instanceof HTMLInputElement)
        )
      }
    >
      {children}
      <AriaTooltip className='tooltip' offset={8} placement={placement}>
        {shortcut === undefined ? label : `${label} (${shortcut})`}
      </AriaTooltip>
    </TooltipTrigger>
  )
}

import { composeClassName } from '@adrienlcp/react-aria'
import type React from 'react'
import {
  SwitchButton,
  type SwitchButtonProps,
  SwitchField,
  type SwitchFieldProps
} from 'react-aria-components'

import './switch.sass'

export type SwitchProps = Omit<SwitchFieldProps, 'children' | 'className'> &
  Pick<SwitchButtonProps, 'className'> & {
    children: React.ReactNode
  }

/** On or off, applied at once: no save button behind it. */
export const Switch: React.FC<SwitchProps> = ({
  children,
  className,
  ...props
}) => (
  <SwitchField {...props}>
    <SwitchButton className={composeClassName(className, 'switch')}>
      <span aria-hidden='true' className='switch-track' />
      <span className='switch-label'>{children}</span>
    </SwitchButton>
  </SwitchField>
)

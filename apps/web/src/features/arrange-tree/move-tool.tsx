import type React from 'react'
import { useState } from 'react'
import {
  Menu,
  MenuItem,
  MenuSection,
  MenuTrigger,
  Popover,
  type PopoverProps
} from 'react-aria-components'

import { Button } from '@/presentation/components/button'
import { ConfirmDialog } from '@/presentation/components/confirm-dialog'
import {
  BalanceIcon,
  ChooseSeveralIcon,
  MoveIcon,
  TreeIcon
} from '@/presentation/components/icons'
import {
  WithTooltip,
  type WithTooltipProps
} from '@/presentation/components/with-tooltip'
import { useTranslate } from '@/presentation/i18n/i18n-context'

import './move-tool.sass'

type MoveToolProps = {
  /** Whether the family recorded any place, so there is something to tidy. */
  isArranged: boolean
  isPending: boolean
  onBalance: () => void
  onChooseSeveral: () => void
  onTidy: () => void
  placement: PopoverProps['placement']
  tooltipPlacement: WithTooltipProps['placement']
}

/** Among the canvas's tools while people can be moved: how to, moving several together, evening the tree out, and the way back to the tidy tree for everyone. */
export const MoveTool: React.FC<MoveToolProps> = ({
  isArranged,
  isPending,
  onBalance,
  onChooseSeveral,
  onTidy,
  placement,
  tooltipPlacement
}) => {
  const translate = useTranslate()
  const [isAsking, setIsAsking] = useState(false)
  const label = translate('tree.arrange.move')

  return (
    <>
      <MenuTrigger>
        <WithTooltip label={label} placement={tooltipPlacement}>
          <Button aria-label={label} variant='quiet'>
            <MoveIcon aria-hidden='true' />
          </Button>
        </WithTooltip>
        <Popover
          className='family-bar-menu-popover move-menu'
          placement={placement}
        >
          <Menu
            className='family-bar-menu'
            disabledKeys={isArranged ? ['help'] : ['help', 'balance', 'tidy']}
          >
            <MenuSection aria-label={label} className='family-bar-menu-section'>
              <MenuItem className='family-bar-menu-item' id='help'>
                {translate('tree.arrange.help')}
              </MenuItem>
            </MenuSection>
            <MenuSection aria-label={label} className='family-bar-menu-section'>
              <MenuItem
                className='family-bar-menu-item'
                id='several'
                onAction={onChooseSeveral}
              >
                <ChooseSeveralIcon aria-hidden='true' />
                {translate('tree.arrange.several')}
              </MenuItem>
              <MenuItem
                className='family-bar-menu-item'
                id='balance'
                onAction={onBalance}
              >
                <BalanceIcon aria-hidden='true' />
                {translate('tree.arrange.balance')}
              </MenuItem>
              <MenuItem
                className='family-bar-menu-item'
                id='tidy'
                onAction={() => setIsAsking(true)}
              >
                <TreeIcon aria-hidden='true' />
                {translate('tree.arrange.tidy')}
              </MenuItem>
            </MenuSection>
          </Menu>
        </Popover>
      </MenuTrigger>
      <ConfirmDialog
        cancelLabel={translate('tree.arrange.cancel')}
        confirmLabel={translate('tree.arrange.confirm')}
        isOpen={isAsking && isArranged}
        isPending={isPending}
        onCancel={() => setIsAsking(false)}
        onConfirm={onTidy}
        title={translate('tree.arrange.title')}
      >
        <p>{translate('tree.arrange.consequence')}</p>
      </ConfirmDialog>
    </>
  )
}

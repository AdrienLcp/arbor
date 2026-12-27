import type React from 'react'

import { Button } from '@/presentation/components/button'
import { RedoIcon, UndoIcon } from '@/presentation/components/icons'
import {
  WithTooltip,
  type WithTooltipProps
} from '@/presentation/components/with-tooltip'
import { useTranslate } from '@/presentation/i18n/i18n-context'

type UndoToolsProps = {
  canRedo: boolean
  canUndo: boolean
  onRedo: () => void
  onUndo: () => void
  tooltipPlacement: WithTooltipProps['placement']
}

/** Among the canvas's tools, always there so that the first change moves none of them: take back the last change, bring it again. */
export const UndoTools: React.FC<UndoToolsProps> = ({
  canRedo,
  canUndo,
  onRedo,
  onUndo,
  tooltipPlacement
}) => {
  const translate = useTranslate()

  return (
    <>
      <WithTooltip
        label={translate('tree.undoLast.undo')}
        placement={tooltipPlacement}
      >
        <Button
          aria-label={translate('tree.undoLast.undo')}
          isDisabled={!canUndo}
          onPress={onUndo}
          variant='quiet'
        >
          <UndoIcon aria-hidden='true' />
        </Button>
      </WithTooltip>
      <WithTooltip
        label={translate('tree.undoLast.redo')}
        placement={tooltipPlacement}
      >
        <Button
          aria-label={translate('tree.undoLast.redo')}
          isDisabled={!canRedo}
          onPress={onRedo}
          variant='quiet'
        >
          <RedoIcon aria-hidden='true' />
        </Button>
      </WithTooltip>
    </>
  )
}

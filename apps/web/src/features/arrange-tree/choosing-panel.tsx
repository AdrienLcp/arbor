import { classNames } from '@adrienlcp/react'
import type React from 'react'
import { useState } from 'react'

import { Button } from '@/presentation/components/button'
import { useTranslate } from '@/presentation/i18n/i18n-context'

import './choosing-panel.sass'

type ChoosingPanelProps = {
  /** How many people are chosen to move together; `null` when they are not being chosen. */
  chosenCount: number | null
  onDone: () => void
}

/** Over a corner of the tree while people are chosen to move together: how many, what to do next, and the way out. */
export const ChoosingPanel: React.FC<ChoosingPanelProps> = ({
  chosenCount,
  onDone
}) => {
  const translate = useTranslate()
  // The words stay as they were while the panel fades out.
  const [lastCount, setLastCount] = useState(0)
  if (chosenCount !== null && chosenCount !== lastCount)
    setLastCount(chosenCount)
  const isShown = chosenCount !== null

  return (
    <div
      className={classNames('choosing-panel', isShown && 'is-shown')}
      inert={!isShown}
    >
      <p role='status'>
        {lastCount === 0
          ? translate('tree.arrange.chooseHelp')
          : translate('tree.arrange.chosen', { count: lastCount })}
      </p>
      <Button className='choosing-panel-done' onPress={onDone}>
        {translate('tree.arrange.done')}
      </Button>
    </div>
  )
}

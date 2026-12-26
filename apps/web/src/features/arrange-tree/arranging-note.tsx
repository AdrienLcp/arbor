import type React from 'react'
import { useState } from 'react'

import { EditFailureNotice } from '@/features/family-edits/edit-failure-notice'
import type { EditFailure } from '@/features/family-edits/use-family-edit'
import { Button } from '@/presentation/components/button'
import { ConfirmDialog } from '@/presentation/components/confirm-dialog'
import { useTranslate } from '@/presentation/i18n/i18n-context'

import './arranging-note.sass'

type ArrangingNoteProps = {
  /** How many people are chosen to move together; `null` when they are not being chosen. */
  chosenCount: number | null
  failure: EditFailure | null
  /** Whether the family recorded any place, so there is something to tidy. */
  isArranged: boolean
  isPending: boolean
  onBalance: () => void
  onChooseSeveral: () => void
  onStopChoosing: () => void
  onTidy: () => void
}

/** Under the tree's title while people can be moved: how to, one by one or together, who sees it, then evening the tree out, or the way back to the tidy tree for everyone. */
export const ArrangingNote: React.FC<ArrangingNoteProps> = ({
  chosenCount,
  failure,
  isArranged,
  isPending,
  onBalance,
  onChooseSeveral,
  onStopChoosing,
  onTidy
}) => {
  const translate = useTranslate()
  const [isAsking, setIsAsking] = useState(false)

  return (
    <>
      {chosenCount === null ? (
        <p className='arranging-note' key='moving'>
          {translate('tree.arrange.help')}
          <span className='arranging-note-actions'>
            <Button
              className='arranging-note-action'
              onPress={onChooseSeveral}
              variant='link'
            >
              {translate('tree.arrange.several')}
            </Button>
            {/* Always there: a button appearing with the first move would push the tree down under the pointer. */}
            <Button
              className='arranging-note-action'
              isDisabled={!isArranged}
              onPress={onBalance}
              variant='link'
            >
              {translate('tree.arrange.balance')}
            </Button>
            <Button
              className='arranging-note-action'
              isDisabled={!isArranged}
              onPress={() => setIsAsking(true)}
              variant='link'
            >
              {translate('tree.arrange.tidy')}
            </Button>
          </span>
        </p>
      ) : (
        <p className='arranging-note' key='choosing'>
          <span role='status'>
            {chosenCount === 0
              ? translate('tree.arrange.chooseHelp')
              : translate('tree.arrange.chosen', { count: chosenCount })}
          </span>
          <span className='arranging-note-actions'>
            <Button
              className='arranging-note-action'
              onPress={onStopChoosing}
              variant='link'
            >
              {translate('tree.arrange.done')}
            </Button>
          </span>
        </p>
      )}
      {failure === null ? null : <EditFailureNotice failure={failure} />}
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

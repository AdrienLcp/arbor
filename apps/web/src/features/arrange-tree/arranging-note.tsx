import type React from 'react'
import { useState } from 'react'

import { EditFailureNotice } from '@/features/family-edits/edit-failure-notice'
import type { EditFailure } from '@/features/family-edits/use-family-edit'
import { Button } from '@/presentation/components/button'
import { ConfirmDialog } from '@/presentation/components/confirm-dialog'
import { useTranslate } from '@/presentation/i18n/i18n-context'

import './arranging-note.sass'

type ArrangingNoteProps = {
  failure: EditFailure | null
  /** Whether the family recorded any place, so there is something to tidy. */
  isArranged: boolean
  isPending: boolean
  onTidy: () => void
}

/** Under the tree's title while people can be moved: how to, who sees it, and the way back to the tidy tree for everyone. */
export const ArrangingNote: React.FC<ArrangingNoteProps> = ({
  failure,
  isArranged,
  isPending,
  onTidy
}) => {
  const translate = useTranslate()
  const [isAsking, setIsAsking] = useState(false)

  return (
    <>
      <p className='arranging-note'>
        {translate('tree.arrange.help')}{' '}
        {/* Always there: a button appearing with the first move would push the tree down under the pointer. */}
        <Button
          className='arranging-note-tidy'
          isDisabled={!isArranged}
          onPress={() => setIsAsking(true)}
          variant='link'
        >
          {translate('tree.arrange.tidy')}
        </Button>
      </p>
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

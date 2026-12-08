import type React from 'react'

import type { FamilyId } from '@arbor/protocol/access'

import { FamilyAppBarSkeleton } from '@/features/family-pages/family-app-bar-skeleton'
import { Button } from '@/presentation/components/button'
import { HistoryIcon } from '@/presentation/components/icons'
import { useTranslate } from '@/presentation/i18n/i18n-context'

import './bin-page.sass'
import './bin-page-skeleton.sass'

/** The bin while its page is on its way: the head as it stands, and the wait in words where the binned people stand, as a bin is most often empty. */
export const BinPageSkeleton: React.FC<{ familyId: FamilyId }> = ({
  familyId
}) => {
  const translate = useTranslate()

  return (
    <>
      <FamilyAppBarSkeleton familyId={familyId} />
      <div className='bin-page'>
        <div className='bin-head'>
          <p className='bin-title'>{translate('binPage.title')}</p>
          <p className='bin-intro'>{translate('binPage.intro')}</p>
          <Button isDisabled variant='link'>
            <HistoryIcon aria-hidden='true' />
            {translate('familyBar.history')}
          </Button>
        </div>
        <p className='bin-empty skeleton-words'>
          {translate('common.loading')}
        </p>
      </div>
    </>
  )
}

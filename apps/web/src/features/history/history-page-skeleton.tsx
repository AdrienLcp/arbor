import type React from 'react'

import type { FamilyId } from '@arbor/protocol/access'

import { FamilyAppBarSkeleton } from '@/features/family-pages/family-app-bar-skeleton'
import { HISTORY_PERSON_QUERY } from '@/infrastructure/router/navigation'
import { Button } from '@/presentation/components/button'
import { BinIcon } from '@/presentation/components/icons'
import { Bone } from '@/presentation/components/skeleton'
import { useTranslate } from '@/presentation/i18n/i18n-context'

import './history-page.sass'
import './history-page-skeleton.sass'

/**
 * The newest day of the history while the log is on its way: its title and
 * whoever signed its last change, which every family has from its creation.
 * Its changes are left out, their count, their lines and the presses under
 * them being the log's to say.
 */
export const HistoryDaysSkeleton: React.FC = () => (
  <div className='history-day'>
    <p className='history-day-title'>
      <Bone className='line history-day-bone' />
    </p>
    <div className='history-runs'>
      <div className='history-run'>
        <div className='history-run-head'>
          <Bone className='history-author-bone' />
          <p className='history-run-author'>
            <Bone className='line history-author-name-bone' />
          </p>
        </div>
      </div>
    </div>
  </div>
)

/** The history while its page is on its way: the head, its link to the bin as an empty bin says it, and the newest day; the wait in words for one person's history, whose title is their name. */
export const HistoryPageSkeleton: React.FC<{
  familyId: FamilyId
  search: string
}> = ({ familyId, search }) => {
  const translate = useTranslate()
  const isOfOnePerson = new URLSearchParams(search).has(HISTORY_PERSON_QUERY)

  return (
    <>
      <FamilyAppBarSkeleton familyId={familyId} />
      <div className='history-page'>
        {isOfOnePerson ? (
          <p className='history-head skeleton-words'>
            {translate('common.loading')}
          </p>
        ) : (
          <>
            <div className='history-head'>
              <p className='history-title'>{translate('history.title')}</p>
              <p className='history-intro'>{translate('history.intro')}</p>
              <div className='history-links'>
                <Button isDisabled variant='link'>
                  <BinIcon aria-hidden='true' />
                  {translate('familyBar.bin')}
                </Button>
              </div>
            </div>
            <HistoryDaysSkeleton />
          </>
        )}
      </div>
    </>
  )
}

import type React from 'react'

import type { FamilyId } from '@arbor/protocol/access'

import { FamilyAppBarSkeleton } from '@/features/family-pages/family-app-bar-skeleton'
import { Bone, BoneLines, countTo } from '@/presentation/components/skeleton'
import { useTranslate } from '@/presentation/i18n/i18n-context'

import './history-page.sass'
import './history-page-skeleton.sass'

const ENTRY_COUNT = 4

/** A day of the history while the log is on its way: its title and its changes as blocks. */
export const HistoryDaysSkeleton: React.FC = () => (
  <div className='history-day'>
    <Bone className='line history-day-bone' />
    <div className='history-run'>
      <div className='history-run-head'>
        <Bone className='history-author-bone' />
        <Bone className='line history-author-name-bone' />
      </div>
      <div className='history-run-entries'>
        {countTo(ENTRY_COUNT).map((entry) => (
          <div className='history-entry' key={entry}>
            <Bone className='line history-time-bone' />
            <div className='history-entry-lines'>
              <BoneLines count={2} />
            </div>
          </div>
        ))}
      </div>
    </div>
  </div>
)

/** The history while its page is on its way: the title, and the first day as blocks. */
export const HistoryPageSkeleton: React.FC<{ familyId: FamilyId }> = ({
  familyId
}) => {
  const translate = useTranslate()

  return (
    <>
      <FamilyAppBarSkeleton familyId={familyId} />
      <div className='history-page'>
        <div className='history-head'>
          <p className='history-title'>{translate('history.title')}</p>
          <p className='history-intro'>{translate('history.intro')}</p>
          <div className='history-links'>
            <Bone className='line history-link-bone' />
          </div>
        </div>
        <HistoryDaysSkeleton />
      </div>
    </>
  )
}

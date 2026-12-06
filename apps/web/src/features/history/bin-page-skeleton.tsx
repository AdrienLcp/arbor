import type React from 'react'

import type { FamilyId } from '@arbor/protocol/access'

import { FamilyAppBarSkeleton } from '@/features/family-pages/family-app-bar-skeleton'
import { PersonLineSkeleton } from '@/features/family-pages/person-line-skeleton'
import { Bone } from '@/presentation/components/skeleton'
import { useTranslate } from '@/presentation/i18n/i18n-context'

import './bin-page.sass'
import './bin-page-skeleton.sass'

/** The bin while its page is on its way: the title, and one binned person as blocks. */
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
          <Bone className='line bin-link-bone' />
        </div>
        <div className='bin-people'>
          <div className='bin-person'>
            <PersonLineSkeleton />
            <p className='bin-person-when'>
              <Bone className='line bin-when-bone' />
            </p>
            <Bone className='bin-button-bone' />
          </div>
        </div>
      </div>
    </>
  )
}

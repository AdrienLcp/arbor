import type React from 'react'

import type { FamilyId } from '@arbor/protocol/access'

import { Bone } from '@/presentation/components/skeleton'
import { useTranslate } from '@/presentation/i18n/i18n-context'

import { FamilyAppBarSkeleton } from './family-app-bar-skeleton'

import './family-share-page.sass'
import './family-share-page-skeleton.sass'

/** The ways to share the family while their page is on its way: the title, and the links as blocks. */
export const FamilySharePageSkeleton: React.FC<{ familyId: FamilyId }> = ({
  familyId
}) => {
  const translate = useTranslate()

  return (
    <>
      <FamilyAppBarSkeleton familyId={familyId} />
      <div className='family-share-page'>
        <div className='family-share-head'>
          <p className='family-share-title'>{translate('familyShare.title')}</p>
          <p className='family-share-intro'>{translate('familyShare.intro')}</p>
        </div>
        <Bone className='shared-link-bone' />
        <Bone className='line share-open-bone' />
      </div>
    </>
  )
}

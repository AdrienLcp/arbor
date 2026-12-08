import type React from 'react'

import type { FamilyId } from '@arbor/protocol/access'

import { DemoNotice } from '@/features/demo/demo-notice'
import { rememberedFamily } from '@/features/family-access/remembered-families'
import { Bone } from '@/presentation/components/skeleton'
import { TreeMark } from '@/presentation/components/tree-mark'
import { useTranslate } from '@/presentation/i18n/i18n-context'

import './who-am-i-page.sass'
import './who-am-i-page-skeleton.sass'

/** "Who are you?" while its page is on its way: the family's remembered name and the question; the wait in words where the people stand, as many as the family has. */
export const WhoAmIPageSkeleton: React.FC<{ familyId: FamilyId }> = ({
  familyId
}) => {
  const translate = useTranslate()
  const { name } = rememberedFamily(familyId)

  return (
    <div className='who-am-i-page'>
      <div className='who-am-i-head'>
        <p className='who-am-i-family'>
          <TreeMark />
          {name ?? <Bone className='line who-am-i-family-bone' />}
        </p>
        <p className='who-am-i-title'>{translate('whoAmI.title')}</p>
        <DemoNotice familyId={familyId} />
      </div>
      <p className='skeleton-words'>{translate('common.loading')}</p>
    </div>
  )
}

import type React from 'react'

import type { FamilyId } from '@arbor/protocol/access'

import { DemoNotice } from '@/features/demo/demo-notice'
import { Button } from '@/presentation/components/button'
import { ChooseIcon } from '@/presentation/components/icons'
import { PHONE_SCREEN } from '@/presentation/components/phone-screen'
import { Bone } from '@/presentation/components/skeleton'
import { useMediaQuery } from '@/presentation/components/use-media-query'
import { useTranslate } from '@/presentation/i18n/i18n-context'

import { FamilyAppBarSkeleton } from './family-app-bar-skeleton'

import '@/presentation/components/combo-box.sass'
import '@/presentation/components/segmented-control.sass'
import './family-tree-page.sass'
import './family-tree-page-skeleton.sass'

/** The views the head offers, as the tree page lists them on each screen. */
const SCOPES_ON_A_PHONE = ['tree', 'page', 'list'] as const
const SCOPES_ON_A_COMPUTER = ['around', 'whole', 'generations', 'list'] as const

/** The tree while its family is on its way: the head's controls as they stand, none chosen yet, and the wait in words on the canvas, whose drawing the family decides. */
export const FamilyTreePageSkeleton: React.FC<{ familyId: FamilyId }> = ({
  familyId
}) => {
  const translate = useTranslate()
  const isPhone = useMediaQuery(PHONE_SCREEN)
  const scopes = isPhone ? SCOPES_ON_A_PHONE : SCOPES_ON_A_COMPUTER

  return (
    <div className='family-tree-screen'>
      <FamilyAppBarSkeleton familyId={familyId} />
      <div className='family-tree-page'>
        <div className='family-tree-head'>
          <div className='family-tree-heading'>
            <p className='family-tree-title'>
              <Bone className='line tree-title-bone' />
            </p>
            <div className='family-tree-notes'>
              <DemoNotice familyId={familyId} />
            </div>
          </div>
          <div className='family-tree-controls'>
            <div className='segmented-control'>
              <span className='segmented-label'>
                {translate('tree.scope.label')}
              </span>
              <span className='segmented-options'>
                {scopes.map((scope) => (
                  <span className='segmented-option' key={scope}>
                    {translate(`tree.scope.${scope}`)}
                  </span>
                ))}
              </span>
            </div>
            <div className='combo-box person-search'>
              <span className='combo-box-label'>
                {translate('tree.search.label')}
              </span>
              <Bone className='field-box' />
            </div>
            <Button className='family-tree-choose' isDisabled variant='ghost'>
              <ChooseIcon aria-hidden='true' />
              {translate('tree.choose.action')}
            </Button>
          </div>
        </div>
        <div className='family-tree-stage'>
          <div className='family-tree-drawing tree-drawing-skeleton'>
            <p className='skeleton-words'>{translate('common.loading')}</p>
            <div className='tree-tools-skeleton' />
          </div>
        </div>
      </div>
    </div>
  )
}

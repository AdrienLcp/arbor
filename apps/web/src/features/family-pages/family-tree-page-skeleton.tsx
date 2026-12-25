import type React from 'react'

import type { FamilyId } from '@arbor/protocol/access'

import { DemoNotice } from '@/features/demo/demo-notice'
import { LookIcon, PhotoIcon } from '@/presentation/components/icons'
import { Bone } from '@/presentation/components/skeleton'
import { useTranslate } from '@/presentation/i18n/i18n-context'

import { BarButtonBone, FamilyAppBarSkeleton } from './family-app-bar-skeleton'

import '@/presentation/components/combo-box.sass'
import './family-tree-page.sass'
import './family-tree-page-skeleton.sass'

/** The tree while its family is on its way: the bar with its tools as they stand, and the wait in words on the canvas, whose drawing the family decides. */
export const FamilyTreePageSkeleton: React.FC<{ familyId: FamilyId }> = ({
  familyId
}) => {
  const translate = useTranslate()

  return (
    <div className='family-tree-screen'>
      <FamilyAppBarSkeleton
        familyId={familyId}
        search={
          <span className='combo-box person-search'>
            <Bone className='tree-search-bone' />
          </span>
        }
        tools={
          <>
            <BarButtonBone
              Icon={LookIcon}
              label={translate('tree.scope.label')}
            />
            <BarButtonBone
              Icon={PhotoIcon}
              label={translate('tree.photos.label')}
            />
          </>
        }
      />
      <div className='family-tree-page'>
        <div className='family-tree-head'>
          <div className='family-tree-notes'>
            <DemoNotice familyId={familyId} />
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

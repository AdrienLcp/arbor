import type React from 'react'

import type { FamilyId } from '@arbor/protocol/access'

import { Button } from '@/presentation/components/button'
import { ChooseIcon } from '@/presentation/components/icons'
import { Bone, countTo } from '@/presentation/components/skeleton'
import { useTranslate } from '@/presentation/i18n/i18n-context'

import { FamilyAppBarSkeleton } from './family-app-bar-skeleton'

import '@/presentation/components/combo-box.sass'
import '@/presentation/components/segmented-control.sass'
import './family-tree-page.sass'
import './family-tree-page-skeleton.sass'

const TOOL_COUNT = 5

/** The tree while its family is on its way: the head's controls as blocks, and on the canvas a couple over their child. */
export const FamilyTreePageSkeleton: React.FC<{ familyId: FamilyId }> = ({
  familyId
}) => {
  const translate = useTranslate()

  return (
    <div className='family-tree-screen'>
      <FamilyAppBarSkeleton familyId={familyId} />
      <div className='family-tree-page'>
        <div className='family-tree-head'>
          <div className='family-tree-heading'>
            <p className='family-tree-title'>
              <Bone className='line tree-title-bone' />
            </p>
            <div className='family-tree-notes' />
          </div>
          <div className='family-tree-controls'>
            <div className='segmented-control'>
              <span className='segmented-label'>
                {translate('tree.scope.label')}
              </span>
              <Bone className='tree-scope-bone' />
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
            <div className='tree-couple-skeleton'>
              <Bone className='tree-sticker-bone' />
              <Bone className='tree-sticker-bone' />
            </div>
            <Bone className='tree-sticker-bone' />
            <div className='tree-tools-skeleton'>
              {countTo(TOOL_COUNT).map((tool) => (
                <Bone className='tree-tool-bone' key={tool} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

import type React from 'react'

import type { FamilyId } from '@arbor/protocol/access'

import { FamilyAppBarSkeleton } from '@/features/family-pages/family-app-bar-skeleton'
import { Button } from '@/presentation/components/button'
import { DownloadIcon } from '@/presentation/components/icons'
import { Bone } from '@/presentation/components/skeleton'
import { useTranslate } from '@/presentation/i18n/i18n-context'

import { PAPER_CHOICES } from './paper-choice'

import '@/presentation/components/choice-list.sass'
import './print-options.sass'
import './print-tree-page.sass'
import './print-tree-page-skeleton.sass'

/** The sheet the page opens on, an A paper lying on its side: its width over its height. */
const LANDSCAPE_SHEET_RATIO = Math.SQRT2

/** The people a sheet can hold, as the options offer them. */
const SCOPE_KINDS = ['whole', 'ancestors', 'descendants'] as const

/** The sheet's preview and the press that downloads it, while the faces it is drawn with are on their way. */
export const PrintResultSkeleton: React.FC<{ sheetRatio: number }> = ({
  sheetRatio
}) => {
  const translate = useTranslate()

  return (
    <>
      <div
        className='print-tree-preview'
        style={{ '--sheet-ratio': sheetRatio }}
      >
        <Bone className='print-preview-bone' />
      </div>
      <Button isDisabled>
        <DownloadIcon aria-hidden='true' />
        {translate('print.download')}
      </Button>
    </>
  )
}

/** Printing while its page is on its way: its words and options already known, the sheet as one block. */
export const PrintTreePageSkeleton: React.FC<{ familyId: FamilyId }> = ({
  familyId
}) => {
  const translate = useTranslate()
  const choices = (labels: readonly string[]) =>
    labels.map((label) => (
      <span className='choice' key={label}>
        <span className='choice-mark' />
        {label}
      </span>
    ))

  return (
    <>
      <FamilyAppBarSkeleton familyId={familyId} />
      <div className='print-tree-page'>
        <div className='print-tree-head'>
          <p className='print-tree-title'>{translate('print.title')}</p>
          <p className='print-tree-intro'>{translate('print.intro')}</p>
        </div>
        <div className='print-tree-body'>
          <div className='print-options'>
            <div className='print-option-group'>
              <div className='choice-list'>
                <span className='field-label'>
                  {translate('print.scope.label')}
                </span>
                {choices(
                  SCOPE_KINDS.map((scope) => translate(`print.scope.${scope}`))
                )}
              </div>
            </div>
            <div className='print-option-group'>
              <div className='choice-list'>
                <span className='field-label'>
                  {translate('print.paper.label')}
                </span>
                {choices(
                  PAPER_CHOICES.map((paper) =>
                    translate(`print.paper.${paper}`)
                  )
                )}
              </div>
            </div>
          </div>
          <div className='print-tree-result'>
            <PrintResultSkeleton sheetRatio={LANDSCAPE_SHEET_RATIO} />
          </div>
        </div>
      </div>
    </>
  )
}

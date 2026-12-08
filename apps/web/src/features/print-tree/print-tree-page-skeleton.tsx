import type React from 'react'

import type { FamilyId } from '@arbor/protocol/access'

import { FamilyAppBarSkeleton } from '@/features/family-pages/family-app-bar-skeleton'
import { Button } from '@/presentation/components/button'
import { DownloadIcon } from '@/presentation/components/icons'
import { Bone } from '@/presentation/components/skeleton'
import { useTranslate } from '@/presentation/i18n/i18n-context'

import { printFormatOf } from './paper-choice'
import { OPENING_CHOICES, PrintOptions } from './print-options'
import { printPlan } from './print-pages'

import './print-tree-page.sass'
import './print-tree-page-skeleton.sass'

/** The sheet the options open on, its drawing's width over its height. */
const OPENING_PLAN = printPlan(
  printFormatOf(OPENING_CHOICES.paper, OPENING_CHOICES.orientation)
)
const OPENING_SHEET_RATIO =
  OPENING_PLAN.drawing.width / OPENING_PLAN.drawing.height

/** No family yet to choose a person from. */
const NO_FACES = new Map()

/** The sheet's preview and the presses that download it, while the faces it is drawn with are on their way. */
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
      <div className='print-tree-share'>
        <p className='print-tree-share-label'>
          {translate('print.share.label')}
        </p>
        <div className='print-tree-share-buttons'>
          <Button isDisabled variant='ghost'>
            <DownloadIcon aria-hidden='true' />
            {translate('print.share.png')}
          </Button>
          <Button isDisabled variant='ghost'>
            <DownloadIcon aria-hidden='true' />
            {translate('print.share.svg')}
          </Button>
        </div>
      </div>
    </>
  )
}

/** Printing while its page is on its way: its words and the options it opens on, the sheet as one block. */
export const PrintTreePageSkeleton: React.FC<{ familyId: FamilyId }> = ({
  familyId
}) => {
  const translate = useTranslate()

  return (
    <>
      <FamilyAppBarSkeleton familyId={familyId} />
      <div className='print-tree-page'>
        <div className='print-tree-head'>
          <p className='print-tree-title'>{translate('print.title')}</p>
          <p className='print-tree-intro'>{translate('print.intro')}</p>
        </div>
        <div className='print-tree-body'>
          <PrintOptions
            choices={{ ...OPENING_CHOICES, personId: '' }}
            faces={NO_FACES}
            onChange={() => undefined}
          />
          <div className='print-tree-result'>
            <PrintResultSkeleton sheetRatio={OPENING_SHEET_RATIO} />
          </div>
        </div>
      </div>
    </>
  )
}

import type React from 'react'

import { Button } from '@/presentation/components/button'
import { AddIcon, LookIcon, PasteIcon } from '@/presentation/components/icons'
import { TreeMark } from '@/presentation/components/tree-mark'
import { useTranslate } from '@/presentation/i18n/i18n-context'

import { CoverSpread } from './cover-spread'
import { HOME_STEPS } from './home-steps'
import { RememberedTrees } from './remembered-trees'

import '@/presentation/components/button.sass'
import './home-page.sass'

/** The cover while its page is on its way: everything on it already known, the trees this device remembers and the spread drawn as the page draws them, its presses disabled. */
export const HomePageSkeleton: React.FC = () => {
  const translate = useTranslate()

  return (
    <div className='home-page'>
      <RememberedTrees />
      <div className='album-cover'>
        <p className='cover-brand'>
          <TreeMark isOnCover />
          {translate('app.name')}
        </p>
        <div className='cover-words'>
          <p className='cover-title'>
            {translate('home.title')}
            <span className='cover-blank'>{translate('home.titleBlank')}</span>
          </p>
          <p className='cover-lead'>{translate('home.lead')}</p>
          <div className='cover-actions'>
            <Button isDisabled variant='cover'>
              <AddIcon aria-hidden='true' />
              {translate('home.create')}
            </Button>
            <Button isDisabled variant='link'>
              <PasteIcon aria-hidden='true' />
              {translate('home.openLink')}
            </Button>
            <Button isDisabled variant='link'>
              <LookIcon aria-hidden='true' />
              {translate('home.demo')}
            </Button>
          </div>
          <p className='cover-fine'>{translate('home.fine')}</p>
          <ol className='cover-steps'>
            {HOME_STEPS.map((step, index) => (
              <li className='cover-step' key={step}>
                <span className='cover-step-number'>{index + 1}</span>
                <span className='cover-step-title'>
                  {translate(`home.steps.${step}.title`)}
                </span>
                {translate(`home.steps.${step}.body`)}
              </li>
            ))}
          </ol>
        </div>
        <CoverSpread />
      </div>
    </div>
  )
}

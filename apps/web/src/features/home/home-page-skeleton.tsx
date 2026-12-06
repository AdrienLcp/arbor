import type React from 'react'

import { rememberedFamilyList } from '@/features/family-access/remembered-families'
import { Button } from '@/presentation/components/button'
import { AddIcon, LookIcon, PasteIcon } from '@/presentation/components/icons'
import { Bone } from '@/presentation/components/skeleton'
import { TreeMark } from '@/presentation/components/tree-mark'
import { useTranslate } from '@/presentation/i18n/i18n-context'

import { HOME_STEPS } from './home-steps'

import '@/presentation/components/button.sass'
import './cover-spread.sass'
import './home-page.sass'
import './home-page-skeleton.sass'
import './remembered-trees.sass'

/** The cover while its page is on its way: everything it says already known, the trees this device remembers by name, the spread and the roles as blocks. */
export const HomePageSkeleton: React.FC = () => {
  const translate = useTranslate()
  const trees = rememberedFamilyList()

  return (
    <div className='home-page'>
      {trees.length === 0 ? null : (
        <div className='remembered-trees'>
          <p className='trees-title'>{translate('home.trees.title')}</p>
          <ul className='tree-list'>
            {trees.map(({ access, familyId }) => (
              <li key={familyId}>
                <span className='button quiet tree-row'>
                  <TreeMark />
                  <span className='tree-text'>
                    <span className='tree-name'>
                      {access.name ?? translate('common.unnamedTree')}
                    </span>
                    <span className='tree-role'>
                      <Bone className='line tree-role-bone' />
                    </span>
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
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
        <div className='cover-spread'>
          <Bone className='cover-spread-bone' />
        </div>
      </div>
    </div>
  )
}

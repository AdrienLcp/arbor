import type React from 'react'

import { Button } from '@/presentation/components/button'
import { AddIcon } from '@/presentation/components/icons'
import { FieldBone } from '@/presentation/components/skeleton'
import { useTranslate } from '@/presentation/i18n/i18n-context'
import { SiteHeader } from '@/presentation/site-header'

import { FounderPreview } from './founder-preview'

import './create-family-page.sass'

/** The form to start a family while its page is on its way: its words already known, its fields empty boxes. */
export const CreateFamilyPageSkeleton: React.FC = () => {
  const translate = useTranslate()

  return (
    <>
      <SiteHeader />
      <div className='create-family-page'>
        <div className='create-family-head'>
          <p className='create-family-title'>
            {translate('createFamily.title')}
          </p>
          <p className='create-family-intro'>
            {translate('createFamily.intro')}
          </p>
        </div>
        <FounderPreview givenNames='' surname='' />
        <div className='create-family-form'>
          <FieldBone label={translate('createFamily.givenNames')} />
          <FieldBone
            description={translate('createFamily.surnameHint')}
            label={translate('createFamily.surname')}
          />
          <FieldBone
            description={translate('createFamily.treeNameHint')}
            label={translate('createFamily.treeName')}
          />
          <Button isBlock isDisabled>
            <AddIcon aria-hidden='true' />
            {translate('createFamily.submit')}
          </Button>
        </div>
      </div>
    </>
  )
}

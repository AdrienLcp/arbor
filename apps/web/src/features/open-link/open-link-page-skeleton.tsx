import type React from 'react'

import { Button } from '@/presentation/components/button'
import { CameraIcon, NextIcon } from '@/presentation/components/icons'
import { FieldBone } from '@/presentation/components/skeleton'
import { useTranslate } from '@/presentation/i18n/i18n-context'
import { SiteHeader } from '@/presentation/site-header'

import './open-link-page.sass'

/** The page that opens a received link while it is on its way: its words already known, its field an empty box. */
export const OpenLinkPageSkeleton: React.FC = () => {
  const translate = useTranslate()

  return (
    <>
      <SiteHeader />
      <div className='open-link-page'>
        <p className='open-link-title'>{translate('openLink.title')}</p>
        <p className='open-link-intro'>{translate('openLink.intro')}</p>
        <div className='open-link-form'>
          <FieldBone label={translate('openLink.field')} />
          <Button isBlock isDisabled>
            {translate('openLink.submit')}
            <NextIcon aria-hidden='true' />
          </Button>
        </div>
        <div className='open-link-qr'>
          <CameraIcon aria-hidden='true' className='open-link-qr-icon' />
          <p className='open-link-qr-title'>{translate('openLink.qr.title')}</p>
          <p className='open-link-qr-body'>{translate('openLink.qr.body')}</p>
        </div>
      </div>
    </>
  )
}

import type React from 'react'

import { Main } from '@/presentation/components/main'
import { DocumentTitle } from '@/presentation/head/document-title'
import { useTranslate } from '@/presentation/i18n/i18n-context'
import { SiteHeader } from '@/presentation/site-header'

import { LegalDocument } from './legal-document'

import './legal-page.sass'

/**
 * The French LCEN's legal notice and the privacy policy, on one page every
 * footer and every family's menu link to: who publishes Arbor, what it keeps about the people in a
 * tree, for how long, and how to have it erased.
 */
export const LegalPage: React.FC = () => {
  const translate = useTranslate()

  return (
    <>
      <SiteHeader />
      <Main className='legal-page'>
        <DocumentTitle>{`${translate('legal.title')} — ${translate('app.name')}`}</DocumentTitle>
        <LegalDocument />
      </Main>
    </>
  )
}

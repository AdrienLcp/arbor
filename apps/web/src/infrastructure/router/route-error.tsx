import type React from 'react'

import { reloadPage } from '@/infrastructure/browser'
import { Button } from '@/presentation/components/button'
import { Main } from '@/presentation/components/main'
import { TextLink } from '@/presentation/components/text-link'
import { DocumentTitle } from '@/presentation/head/document-title'
import { useTranslate } from '@/presentation/i18n/i18n-context'
import { SiteFooter } from '@/presentation/site-footer'

import { paths, useRouteFailure } from './navigation'

import './route-error.sass'

/**
 * Replaces the whole app, footer included, when a route throws. Outside the
 * router's link provider, its link home loads the page anew, which also clears
 * a half-broken state.
 */
export const ErrorScreen: React.FC = () => {
  const translate = useTranslate()
  const reason = useRouteFailure()

  return (
    <>
      <Main className='route-error'>
        <DocumentTitle>{`${translate('error.screen.title')} — ${translate('app.name')}`}</DocumentTitle>
        <h1>{translate('error.screen.title')}</h1>
        <p>{translate('error.screen.message')}</p>
        <Button onPress={reloadPage}>{translate('error.screen.reload')}</Button>
        <TextLink href={paths.home}>{translate('error.screen.home')}</TextLink>
        <code className='route-error-detail'>{reason}</code>
      </Main>
      <SiteFooter />
    </>
  )
}

/** The page for an address no route owns. */
export const NotFoundPage: React.FC = () => {
  const translate = useTranslate()

  return (
    <Main className='route-error'>
      <DocumentTitle>{`${translate('notFound.title')} — ${translate('app.name')}`}</DocumentTitle>
      <h1>{translate('notFound.title')}</h1>
      <TextLink href={paths.home}>{translate('notFound.home')}</TextLink>
    </Main>
  )
}

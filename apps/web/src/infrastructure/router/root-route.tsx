import { AriaRouterProvider } from '@adrienlcp/react-router'
import type React from 'react'
import { useEffect, useRef, useState, ViewTransition } from 'react'
import { Outlet, ScrollRestoration, useLocation } from 'react-router'

import { markAppHydrated } from '@/infrastructure/browser'
import { focusMain } from '@/presentation/components/main'
import { PageCameThroughSkeleton } from '@/presentation/components/skeleton'
import { SiteFooter } from '@/presentation/site-footer'

import { pageUnderneath, usePathOnItsWay } from './navigation'
import { PageSkeleton } from './page-skeleton'

/** A full load starts at the top on its own; a client-side navigation leaves focus on the link that started it. */
const useFocusMainOnNavigation = (pathname: string): void => {
  const previousPathname = useRef(pathname)

  useEffect(() => {
    if (previousPathname.current === pathname) {
      return
    }

    previousPathname.current = pathname
    focusMain({ preventScroll: true })
  }, [pathname])
}

/** The layout every page sits in: client-side links, a cross-fade between pages and the skeletons of pages on their way, the footer, focus and scroll. */
export const RootRoute: React.FC = () => {
  const { pathname } = useLocation()
  const pathOnItsWay = usePathOnItsWay()
  useFocusMainOnNavigation(pathname)
  const page = pageUnderneath(pathname)
  const pageOnItsWay =
    pathOnItsWay === null ? null : pageUnderneath(pathOnItsWay)
  const isWaitingForPage = pageOnItsWay !== null && pageOnItsWay !== page
  // The first page always stood as a skeleton while the app loaded.
  const [arrival, setArrival] = useState({ page, viaSkeleton: true })

  if (isWaitingForPage) {
    if (arrival.page !== pageOnItsWay || !arrival.viaSkeleton) {
      setArrival({ page: pageOnItsWay, viaSkeleton: true })
    }
  } else if (arrival.page !== page) {
    setArrival({ page, viaSkeleton: false })
  }

  useEffect(() => {
    markAppHydrated()
  }, [])

  return (
    <AriaRouterProvider>
      <ViewTransition
        default='none'
        enter='auto'
        exit='auto'
        key={isWaitingForPage ? `${pageOnItsWay}:skeleton` : page}
      >
        {isWaitingForPage ? (
          <PageSkeleton hasWaitedABeat pathname={pathOnItsWay ?? page} />
        ) : (
          <PageCameThroughSkeleton value={arrival.viaSkeleton}>
            <Outlet />
          </PageCameThroughSkeleton>
        )}
      </ViewTransition>
      <SiteFooter />
      <ScrollRestoration />
    </AriaRouterProvider>
  )
}

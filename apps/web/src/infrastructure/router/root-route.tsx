import {
  AriaRouterProvider,
  NavigationStage,
  useSlowNavigation
} from '@adrienlcp/react-router'
import type React from 'react'
import { useEffect, useRef, useState } from 'react'
import { Outlet, ScrollRestoration, useLocation } from 'react-router'

import { markAppHydrated } from '@/infrastructure/browser'
import { focusMain, isFocusInMain } from '@/presentation/components/main'
import { PageCameThroughSkeleton } from '@/presentation/components/skeleton'
import { SiteFooter } from '@/presentation/site-footer'

import { pageUnderneath } from './navigation'
import { hasPageSkeleton, PageSkeleton } from './page-skeleton'

/** A full load starts at the top on its own; a client-side navigation leaves focus on the link that started it. */
const useFocusMainOnNavigation = (pathname: string): void => {
  const previousPathname = useRef(pathname)

  useEffect(() => {
    if (previousPathname.current === pathname) {
      return
    }

    const isSamePage =
      pageUnderneath(previousPathname.current) === pageUnderneath(pathname)
    previousPathname.current = pathname
    // The address follows a closed sheet a moment later: someone already typing in the tree's search keeps it.
    if (isSamePage && document.activeElement instanceof HTMLInputElement) return
    // The page shows before this runs: whatever the visitor already reached on it keeps the focus.
    if (!isSamePage && isFocusInMain()) return
    focusMain({ preventScroll: true })
  }, [pathname])
}

/** Whether the page on screen took the place of its own skeleton, which `NavigationStage` drew for it. */
const useCameThroughSkeleton = (pathname: string): boolean => {
  const slow = useSlowNavigation()
  const page = pageUnderneath(pathname)
  const coming = slow === null ? null : pageUnderneath(slow.pathname)
  // The first page always stood as a skeleton while the app loaded.
  const [arrival, setArrival] = useState({ page, viaSkeleton: true })

  if (coming !== null && coming !== page) {
    if (arrival.page !== coming || !arrival.viaSkeleton) {
      setArrival({ page: coming, viaSkeleton: true })
    }
  } else if (arrival.page !== page) {
    setArrival({ page, viaSkeleton: false })
  }

  return arrival.viaSkeleton
}

/** The layout every page sits in: client-side links, a cross-fade between pages and the skeletons of pages on their way, the footer, focus and scroll. */
export const RootRoute: React.FC = () => {
  const { pathname } = useLocation()
  useFocusMainOnNavigation(pathname)
  const cameThroughSkeleton = useCameThroughSkeleton(pathname)

  useEffect(() => {
    markAppHydrated()
  }, [])

  return (
    <AriaRouterProvider>
      <NavigationStage
        pageOf={pageUnderneath}
        skeletonOf={(location) =>
          hasPageSkeleton(location) ? (
            <PageSkeleton
              hasWaitedABeat
              pathname={location.pathname}
              search={location.search}
            />
          ) : null
        }
      >
        <PageCameThroughSkeleton value={cameThroughSkeleton}>
          <Outlet />
        </PageCameThroughSkeleton>
      </NavigationStage>
      <SiteFooter />
      <ScrollRestoration />
    </AriaRouterProvider>
  )
}

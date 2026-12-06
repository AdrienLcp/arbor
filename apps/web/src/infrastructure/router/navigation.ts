import { WAITING_STATUS_DELAY_MS } from '@adrienlcp/react'
import { ignoreSupersededNavigation } from '@adrienlcp/react-router'
import type React from 'react'
import { createElement, startTransition, useEffect, useState } from 'react'
import {
  generatePath,
  matchPath,
  Navigate,
  type PathParam,
  useLoaderData,
  useLocation,
  useNavigate,
  useNavigation,
  useOutlet,
  useRevalidator,
  useRouteLoaderData,
  useSearchParams
} from 'react-router'

import { type FamilyId, familyIdSchema } from '@arbor/protocol/access'
import { type EntityId, entityIdSchema } from '@arbor/protocol/entity-id'
import { PAGE_ROUTES } from '@arbor/protocol/page-routes'

export const paths = PAGE_ROUTES

/** Names a layout route, so the pages below it can read the data it loaded. */
export const ROUTE_IDS = {
  family: 'family'
} as const
type RouteId = (typeof ROUTE_IDS)[keyof typeof ROUTE_IDS]

const pathFor = <TPath extends string>(
  path: TPath,
  params: Record<PathParam<TPath>, string>
): string => generatePath<string>(path, params)

export const familyPathFor = (familyId: FamilyId): string =>
  pathFor(paths.family, { familyId })

export const whoAmIPathFor = (familyId: FamilyId): string =>
  pathFor(paths.whoAmI, { familyId })

export const familySharePathFor = (familyId: FamilyId): string =>
  pathFor(paths.familyShare, { familyId })

export const familyTreePathFor = (familyId: FamilyId): string =>
  pathFor(paths.familyTree, { familyId })

export const personSheetPathFor = ({
  familyId,
  personId
}: {
  familyId: FamilyId
  personId: EntityId
}): string => pathFor(paths.personSheet, { familyId, personId })

export const familySettingsPathFor = (familyId: FamilyId): string =>
  pathFor(paths.familySettings, { familyId })

export const familyPrintPathFor = (familyId: FamilyId): string =>
  pathFor(paths.familyPrint, { familyId })

export const familyBinPathFor = (familyId: FamilyId): string =>
  pathFor(paths.familyBin, { familyId })

/** The query field that narrows the history to one person's sheet. */
export const HISTORY_PERSON_QUERY = 'person'

/** The family's history, or only what touched one person when one is named. */
export const familyHistoryPathFor = ({
  familyId,
  personId = null
}: {
  familyId: FamilyId
  personId?: EntityId | null
}): string => {
  const path = pathFor(paths.familyHistory, { familyId })
  return personId === null
    ? path
    : `${path}?${new URLSearchParams({ [HISTORY_PERSON_QUERY]: personId })}`
}

/** The person the history's address narrows it to, `null` for the whole family. */
export const useHistoryPersonId = (): EntityId | null => {
  const [searchParams] = useSearchParams()
  const personId = entityIdSchema.safeParse(
    searchParams.get(HISTORY_PERSON_QUERY)
  )
  return personId.success ? personId.data : null
}

/** The query fields that light up, on the tree, how one person is related to another. */
const KINSHIP_QUERY = { personId: 'from', relativeId: 'to' } as const

export type KinshipPair = { personId: EntityId; relativeId: EntityId }

/** The whole tree with the path from one person to another lit up. */
export const kinshipTreePathFor = ({
  familyId,
  personId,
  relativeId
}: KinshipPair & { familyId: FamilyId }): string =>
  `${familyTreePathFor(familyId)}?${new URLSearchParams({
    [KINSHIP_QUERY.personId]: personId,
    [KINSHIP_QUERY.relativeId]: relativeId
  })}`

/** The two people whose path the tree's address lights up, `null` when it lights none. */
export const useLitKinshipPair = (): KinshipPair | null => {
  const [searchParams] = useSearchParams()
  const personId = entityIdSchema.safeParse(
    searchParams.get(KINSHIP_QUERY.personId)
  )
  const relativeId = entityIdSchema.safeParse(
    searchParams.get(KINSHIP_QUERY.relativeId)
  )
  return personId.success && relativeId.success
    ? { personId: personId.data, relativeId: relativeId.data }
    : null
}

type Loader = (...args: never[]) => unknown

/** What the current route's loader resolved. */
export const useRouteData = <TLoader extends Loader>() =>
  useLoaderData<Awaited<ReturnType<TLoader>>>()

/** What a layout route above the current page resolved; only a page below that layout may ask. */
export const useLayoutData = <TLoader extends Loader>(routeId: RouteId) => {
  const layoutData = useRouteLoaderData<Awaited<ReturnType<TLoader>>>(routeId)

  if (layoutData === undefined) {
    throw new Error(`Rendered outside the "${routeId}" route`)
  }

  return layoutData
}

/** Runs the loaders of the routes on screen again, after a change they read. */
export const useRefreshRouteData = (): (() => Promise<void>) => {
  const { revalidate } = useRevalidator()

  return () => revalidate()
}

type NavigateToOptions = {
  /** Replaces the current history entry, so Back skips the page left behind. */
  replace?: boolean
  /** What the next page is told about how it was reached, kept out of its address. */
  state?: unknown
}

/** The person whose sheet the address opens, `null` on any other page. Read from the address, so the tree page above the sheet's route sees it too. */
export const useSheetPersonId = (): EntityId | null => {
  const { pathname } = useLocation()
  const sheetPage = matchPath(paths.personSheet, pathname)
  const personId = entityIdSchema.safeParse(sheetPage?.params.personId)

  return personId.success ? personId.data : null
}

/** The page an address shows underneath: a sheet over the tree is still the tree page, which stays mounted while sheets open and close. */
export const pageUnderneath = (pathname: string): string => {
  const familyId = familyIdSchema.safeParse(
    matchPath(paths.personSheet, pathname)?.params.familyId
  )

  return familyId.success ? familyTreePathFor(familyId.data) : pathname
}

/** An on-screen Back that does what the device's Back does, or opens `fallback` when the page was opened from its address. */
export const useGoBack = (fallback: string): (() => void) => {
  const navigate = useNavigate()

  return () => {
    const hasPageBehind = Number(window.history.state?.idx ?? 0) > 0
    void Promise.resolve(
      hasPageBehind ? navigate(-1) : navigate(fallback, { replace: true })
    ).catch(ignoreSupersededNavigation)
  }
}

/** Moves to a page after an action — a family just created — rather than from a link. */
export const useNavigateTo = (): ((
  path: string,
  options?: NavigateToOptions
) => void) => {
  const navigate = useNavigate()

  return (path, options) => {
    void Promise.resolve(navigate(path, options)).catch(
      ignoreSupersededNavigation
    )
  }
}

/**
 * The address a navigation is taking the visitor to, once it has lasted a
 * beat; `null` until then, and when nothing is on its way. Under a beat the
 * page being left stays as it is.
 */
export const usePathOnItsWay = (): string | null => {
  const { location } = useNavigation()
  const [lateKey, setLateKey] = useState<string | null>(null)
  const pendingKey = location?.key ?? null

  useEffect(() => {
    if (pendingKey === null) return
    const timer = setTimeout(
      () => startTransition(() => setLateKey(pendingKey)),
      WAITING_STATUS_DELAY_MS
    )
    return () => clearTimeout(timer)
  }, [pendingKey])

  return location !== undefined && lateKey === pendingKey
    ? location.pathname
    : null
}

/** Whether a press on a link to `href` started the navigation still on its way. */
export const useIsOnItsWayTo = (href: string | undefined): boolean => {
  const { location } = useNavigation()

  return (
    href !== undefined &&
    location !== undefined &&
    `${location.pathname}${location.search}` === href
  )
}

/** What the page that sent the visitor here told it, `null` when it was opened from its address. */
export const useNavigationState = (): unknown => useLocation().state ?? null

/** The family a family page's address names, `null` for any other address. */
export const familyIdInPath = (pathname: string): FamilyId | null => {
  const familyPage = matchPath({ end: false, path: paths.family }, pathname)
  const familyId = familyIdSchema.safeParse(familyPage?.params.familyId)

  return familyId.success ? familyId.data : null
}

/** The family a route's `:familyId` names, `null` when it cannot be one. */
export const familyIdParam = (
  params: Readonly<Record<string, string | undefined>>
): FamilyId | null => {
  const familyId = familyIdSchema.safeParse(params.familyId)

  return familyId.success ? familyId.data : null
}

/** The page a layout route renders below itself, `null` when the layout is the page. */
export const useChildPage = (): React.ReactNode => useOutlet()

/** Sends the visitor on to another page as soon as this one renders, in place of it in the history. */
export const Redirect: React.FC<{ to: string }> = ({ to }) =>
  createElement(Navigate, { replace: true, to })

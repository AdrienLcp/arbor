import type React from 'react'
import { matchPath } from 'react-router'

import type { FamilyId } from '@arbor/protocol/access'

import { CreateFamilyPageSkeleton } from '@/features/create-family/create-family-page-skeleton'
import { FamilySettingsPageSkeleton } from '@/features/family-pages/family-settings-page-skeleton'
import { FamilySharePageSkeleton } from '@/features/family-pages/family-share-page-skeleton'
import { FamilyTreePageSkeleton } from '@/features/family-pages/family-tree-page-skeleton'
import { WhoAmIPageSkeleton } from '@/features/family-pages/who-am-i-page-skeleton'
import { BinPageSkeleton } from '@/features/history/bin-page-skeleton'
import { HistoryPageSkeleton } from '@/features/history/history-page-skeleton'
import { HomePageSkeleton } from '@/features/home/home-page-skeleton'
import { LegalPageSkeleton } from '@/features/legal/legal-page-skeleton'
import { OpenLinkPageSkeleton } from '@/features/open-link/open-link-page-skeleton'
import { PrintTreePageSkeleton } from '@/features/print-tree/print-tree-page-skeleton'
import { Skeleton } from '@/presentation/components/skeleton'
import { useTranslate } from '@/presentation/i18n/i18n-context'

import { familyIdInPath, paths } from './navigation'

type RoutedPath = (typeof paths)[keyof typeof paths]

const OUTSIDE_A_FAMILY: Partial<Record<RoutedPath, React.FC>> = {
  [paths.createFamily]: CreateFamilyPageSkeleton,
  [paths.home]: HomePageSkeleton,
  [paths.legal]: LegalPageSkeleton,
  [paths.openLink]: OpenLinkPageSkeleton
}

/** A family's own address opens its tree, and a sheet slides in over the tree once it is drawn. */
const INSIDE_A_FAMILY: Partial<
  Record<RoutedPath, React.FC<{ familyId: FamilyId }>>
> = {
  [paths.family]: FamilyTreePageSkeleton,
  [paths.familyBin]: BinPageSkeleton,
  [paths.familyHistory]: HistoryPageSkeleton,
  [paths.familyPrint]: PrintTreePageSkeleton,
  [paths.familySettings]: FamilySettingsPageSkeleton,
  [paths.familyShare]: FamilySharePageSkeleton,
  [paths.familyTree]: FamilyTreePageSkeleton,
  [paths.personSheet]: FamilyTreePageSkeleton,
  [paths.whoAmI]: WhoAmIPageSkeleton
}

const screenOf = (pathname: string): React.ReactNode => {
  const isAt = (path: string) => matchPath(path, pathname) !== null
  const familyId = familyIdInPath(pathname)
  const OutsideScreen = Object.entries(OUTSIDE_A_FAMILY).find(([path]) =>
    isAt(path)
  )?.[1]
  const InsideScreen = Object.entries(INSIDE_A_FAMILY).find(([path]) =>
    isAt(path)
  )?.[1]

  if (OutsideScreen !== undefined) return <OutsideScreen />
  if (InsideScreen !== undefined && familyId !== null) {
    return <InsideScreen familyId={familyId} />
  }
  return null
}

type PageSkeletonProps = {
  /** The wait already lasted a beat: the skeleton stands at once, brought in by the page's view transition. */
  hasWaitedABeat?: boolean
  /** The address of the page on its way. */
  pathname: string
}

/** The skeleton of the page an address opens; nothing for an address no page answers, which has nothing to wait for. */
export const PageSkeleton: React.FC<PageSkeletonProps> = ({
  hasWaitedABeat = false,
  pathname
}) => {
  const translate = useTranslate()
  const screen = screenOf(pathname)

  return screen === null ? null : (
    <Skeleton
      className='page-skeleton'
      hasWaitedABeat={hasWaitedABeat}
      label={translate('common.loading')}
    >
      {screen}
    </Skeleton>
  )
}

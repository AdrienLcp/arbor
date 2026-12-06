import type React from 'react'

import { familyTreePathFor, Redirect } from '@/infrastructure/router/navigation'
import { Skeleton } from '@/presentation/components/skeleton'
import { useTranslate } from '@/presentation/i18n/i18n-context'

import { useOpenFamily } from './family-loader'
import { FamilyTreePageSkeleton } from './family-tree-page-skeleton'

/** The family's own address opens its tree, for everyone: "Who are you?" waits for the first change. The tree's skeleton stands while its page is on its way. */
export const FamilyEntryPage: React.FC = () => {
  const translate = useTranslate()
  const { familyId } = useOpenFamily()

  return (
    <>
      <Redirect to={familyTreePathFor(familyId)} />
      <Skeleton className='page-skeleton' label={translate('common.loading')}>
        <FamilyTreePageSkeleton familyId={familyId} />
      </Skeleton>
    </>
  )
}

import type React from 'react'
import { useId, useState, ViewTransition } from 'react'

import { DeleteFamilySettings } from '@/features/family-deletion/delete-family-settings'
import { FailureNotice } from '@/presentation/components/failure-notice'
import { Skeleton } from '@/presentation/components/skeleton'
import { useTranslate } from '@/presentation/i18n/i18n-context'

import { FamilyLinkSettings } from './family-link-settings'
import { useOpenFamily } from './family-loader'
import { FamilyNameSettings } from './family-name-settings'
import { KeeperOverviewSkeleton } from './family-settings-page-skeleton'
import { NewKeeperSettings } from './new-keeper-settings'
import { ReaderLinkSettings } from './reader-link-settings'
import { StartingCoupleSettings } from './starting-couple-settings'
import { StorageUsageSettings } from './storage-usage-settings'
import { useKeeperOverview } from './use-keeper-overview'

import './settings-section.sass'

/** The settings that read the keeper's overview: remounted to load it again after a change. */
const OverviewSettings: React.FC<{ onChanged: () => void }> = ({
  onChanged
}) => {
  const translate = useTranslate()
  const { familyId, key } = useOpenFamily()
  const overview = useKeeperOverview({ familyId, key })

  if (overview === 'loading') {
    return (
      <ViewTransition default='none' exit='fade-leave'>
        <Skeleton
          className='settings-overview-skeleton'
          label={translate('familySettings.loading')}
        >
          <KeeperOverviewSkeleton />
        </Skeleton>
      </ViewTransition>
    )
  }

  if (overview === 'failed') {
    return <FailureNotice>{translate('common.failed')}</FailureNotice>
  }

  return (
    <ViewTransition default='none' enter='fade-reveal'>
      <ReaderLinkSettings keys={overview.keys} onChanged={onChanged} />
      <StorageUsageSettings usage={overview.usage} />
    </ViewTransition>
  )
}

/** What only a keeper can do: rename the family, choose the couple its tree starts from, replace the family link, hand out other links, watch the room the family takes, delete it. */
export const KeeperSettings: React.FC = () => {
  const translate = useTranslate()
  const titleId = useId()
  const [overviewRevision, setOverviewRevision] = useState(0)

  return (
    <section aria-labelledby={titleId} className='settings-group'>
      <h2 className='settings-group-title' id={titleId}>
        {translate('familySettings.keeper.title')}
      </h2>
      <FamilyNameSettings />
      <StartingCoupleSettings />
      <FamilyLinkSettings />
      <OverviewSettings
        key={overviewRevision}
        onChanged={() => setOverviewRevision((revision) => revision + 1)}
      />
      <NewKeeperSettings />
      <DeleteFamilySettings />
    </section>
  )
}

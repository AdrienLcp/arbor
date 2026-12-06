import type React from 'react'

import type { FamilyId } from '@arbor/protocol/access'

import { strongestRole } from '@/features/family-access/family-access'
import { rememberedFamily } from '@/features/family-access/remembered-families'
import { Button } from '@/presentation/components/button'
import { HomeIcon, PersonIcon } from '@/presentation/components/icons'
import { Bone, BoneLines, FieldBone } from '@/presentation/components/skeleton'
import { useTranslate } from '@/presentation/i18n/i18n-context'
import { ThemeSwitch } from '@/presentation/theme/theme-switch'

import { FamilyAppBarSkeleton } from './family-app-bar-skeleton'

import './family-settings-page.sass'
import './me-summary.sass'
import './family-settings-page-skeleton.sass'
import './settings-section.sass'

/** The keeper's links and the room the family takes, while the overview they read is on its way. */
export const KeeperOverviewSkeleton: React.FC = () => (
  <>
    <div className='settings-item'>
      <Bone className='line settings-title-bone' />
      <p className='settings-item-body'>
        <BoneLines count={3} />
      </p>
      <Bone className='settings-button-bone' />
    </div>
    <div className='settings-item'>
      <Bone className='line settings-title-bone' />
      <Bone className='settings-meter-bone' />
    </div>
  </>
)

/** The settings while their page is on its way: what this device holds as it is, the keeper's part as blocks for a device that keeps the family. */
export const FamilySettingsPageSkeleton: React.FC<{ familyId: FamilyId }> = ({
  familyId
}) => {
  const translate = useTranslate()
  const isKeeper = strongestRole(rememberedFamily(familyId)) === 'keeper'

  return (
    <>
      <FamilyAppBarSkeleton familyId={familyId} />
      <div className='family-settings-page'>
        <p className='family-settings-title'>
          {translate('familySettings.title')}
        </p>
        <div className='settings-group'>
          <p className='settings-group-title'>
            {translate('familySettings.device.title')}
          </p>
          <div className='settings-item'>
            <p className='me-summary'>
              <PersonIcon aria-hidden='true' className='me-summary-icon' />
              <span className='settings-me-bone'>
                <BoneLines count={2} />
              </span>
            </p>
          </div>
          <div className='settings-item'>
            <ThemeSwitch />
          </div>
          <div className='settings-item'>
            <Button isDisabled variant='link'>
              <HomeIcon aria-hidden='true' />
              {translate('familySettings.device.trees')}
            </Button>
          </div>
        </div>
        {isKeeper ? (
          <div className='settings-group'>
            <p className='settings-group-title'>
              {translate('familySettings.keeper.title')}
            </p>
            <div className='settings-item'>
              <div className='settings-item-form'>
                <FieldBone
                  description={translate('familySettings.name.hint')}
                  label={translate('familySettings.name.field')}
                />
                <Bone className='settings-button-bone' />
              </div>
            </div>
            <KeeperOverviewSkeleton />
          </div>
        ) : null}
      </div>
    </>
  )
}

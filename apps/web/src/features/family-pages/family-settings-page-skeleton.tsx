import type React from 'react'

import type { FamilyId } from '@arbor/protocol/access'

import { ONLOOKER, strongestRole } from '@/features/family-access/family-access'
import { rememberedFamily } from '@/features/family-access/remembered-families'
import { Button } from '@/presentation/components/button'
import {
  AddKeeperIcon,
  BinIcon,
  CheckIcon,
  HomeIcon,
  PersonIcon,
  ReplaceIcon
} from '@/presentation/components/icons'
import { Bone, FieldBone } from '@/presentation/components/skeleton'
import { useTranslate } from '@/presentation/i18n/i18n-context'
import { PhotoToneSwitch } from '@/presentation/theme/photo-tone'
import { ThemeSwitch } from '@/presentation/theme/theme-switch'

import { FamilyAppBarSkeleton } from './family-app-bar-skeleton'

import '@/presentation/components/meter.sass'
import '@/presentation/components/switch.sass'
import './family-settings-page.sass'
import '@/presentation/components/text-link.sass'
import './me-summary.sass'
import './family-settings-page-skeleton.sass'
import './settings-section.sass'

/** The sentence the device can already say of its visitor, `null` for a person of the tree, whose name the family holds. */
const useKnownMeSentence = (familyId: FamilyId): string | null => {
  const translate = useTranslate()
  const { me } = rememberedFamily(familyId)
  if (me === ONLOOKER) return translate('me.onlooker')
  if (me?.kind === 'named') return translate('me.is', { name: me.name })
  return null
}

/** Who the visitor said they are, as the device remembers it: its own words where it knows them, two lines where the family holds the name. */
const MeSummarySkeleton: React.FC<{ familyId: FamilyId }> = ({ familyId }) => {
  const translate = useTranslate()
  const access = rememberedFamily(familyId)
  const sentence = useKnownMeSentence(familyId)

  if ((strongestRole(access) ?? 'reader') === 'reader') {
    return <p className='me-summary'>{translate('me.reader')}</p>
  }

  return (
    <p className='me-summary'>
      <PersonIcon aria-hidden='true' className='me-summary-icon' />
      {access.me === null ? (
        <span>
          {translate('me.nobody')}{' '}
          <Button className='me-summary-ask' isDisabled variant='link'>
            {translate('me.tell')}
          </Button>
        </span>
      ) : sentence === null ? (
        <Bone className='line settings-me-bone' />
      ) : (
        <span>
          {sentence} <span className='text-link'>{translate('me.change')}</span>
        </span>
      )}
    </p>
  )
}

type SettingsItemSkeletonProps = {
  action: string
  body: string
  /** The press's icon, as the page draws it. */
  icon: React.ReactNode
  title: string
}

/** A keeper's setting that reads nothing of the family: its title, its words and its press, as the page draws them. */
const SettingsItemSkeleton: React.FC<SettingsItemSkeletonProps> = ({
  action,
  body,
  icon,
  title
}) => (
  <div className='settings-item'>
    <p className='settings-item-title'>{title}</p>
    <p className='settings-item-body'>{body}</p>
    <Button isDisabled variant='ghost'>
      {icon}
      {action}
    </Button>
  </div>
)

/** The reader link and the room the family takes, while the overview they read is on its way: their words as the page says them, what the overview says as blocks. */
export const KeeperOverviewSkeleton: React.FC = () => {
  const translate = useTranslate()

  return (
    <>
      <div className='settings-item'>
        <p className='settings-item-title'>
          {translate('familySettings.readerLink.title')}
        </p>
        <p className='settings-item-body'>
          {translate('familySettings.readerLink.body')}
        </p>
        <p className='settings-item-body'>
          <Bone className='line settings-status-bone' />
        </p>
        <div className='settings-item-actions'>
          <Bone className='settings-button-bone' />
        </div>
        <span className='switch'>
          <Bone className='switch-track' />
          <span className='switch-label'>
            {translate('familySettings.readerLink.hideLiving')}
          </span>
        </span>
      </div>
      <div className='settings-item'>
        <p className='settings-item-title'>
          {translate('familySettings.usage.title')}
        </p>
        <span className='meter'>
          <span className='meter-head'>
            <span className='meter-label'>
              {translate('familySettings.usage.label')}
            </span>
            <span className='meter-value'>
              <Bone className='line settings-usage-bone' />
            </span>
          </span>
          <Bone className='meter-bar' />
        </span>
      </div>
    </>
  )
}

/** The settings while their page is on its way: what this device holds as it is, and for a device that keeps the family the keeper's part as the page lays it out, what the family alone says as blocks. */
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
            <MeSummarySkeleton familyId={familyId} />
          </div>
          <div className='settings-item'>
            <ThemeSwitch />
          </div>
          <div className='settings-item'>
            <PhotoToneSwitch />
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
                <div className='settings-item-actions'>
                  <Button isDisabled variant='ghost'>
                    <CheckIcon aria-hidden='true' />
                    {translate('familySettings.name.save')}
                  </Button>
                </div>
                <p className='settings-item-body' />
              </div>
            </div>
            <div className='settings-item'>
              <p className='settings-item-title'>
                {translate('familySettings.startingCouple.title')}
              </p>
              <p className='settings-item-body'>
                {translate('familySettings.startingCouple.body')}
              </p>
              <p className='settings-item-value'>
                <Bone className='line settings-status-bone' />
              </p>
              <FieldBone
                label={translate('familySettings.startingCouple.field')}
              />
              <div className='settings-item-actions'>
                <Button isDisabled variant='ghost'>
                  {translate('familySettings.startingCouple.clear')}
                </Button>
              </div>
            </div>
            <SettingsItemSkeleton
              action={translate('familySettings.familyLink.replace')}
              body={translate('familySettings.familyLink.body')}
              icon={<ReplaceIcon aria-hidden='true' />}
              title={translate('familySettings.familyLink.title')}
            />
            <KeeperOverviewSkeleton />
            <SettingsItemSkeleton
              action={translate('familySettings.newKeeper.create')}
              body={translate('familySettings.newKeeper.body')}
              icon={<AddKeeperIcon aria-hidden='true' />}
              title={translate('familySettings.newKeeper.title')}
            />
            <SettingsItemSkeleton
              action={translate('familyDeletion.open')}
              body={translate('familyDeletion.body')}
              icon={<BinIcon aria-hidden='true' />}
              title={translate('familyDeletion.title')}
            />
          </div>
        ) : null}
      </div>
    </>
  )
}

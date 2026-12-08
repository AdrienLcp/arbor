import { classNames } from '@adrienlcp/react'
import type React from 'react'

import type { AccessKey, FamilyId } from '@arbor/protocol/access'
import { familyLinkFor } from '@arbor/protocol/family-link'

import { strongestRole } from '@/features/family-access/family-access'
import { rememberedFamily } from '@/features/family-access/remembered-families'
import { canShareLinks, pageOrigin } from '@/infrastructure/browser'
import { Button } from '@/presentation/components/button'
import {
  CopyIcon,
  KeyIcon,
  NextIcon,
  ShareIcon
} from '@/presentation/components/icons'
import { Bone } from '@/presentation/components/skeleton'
import { useTranslate } from '@/presentation/i18n/i18n-context'

import { FamilyAppBarSkeleton } from './family-app-bar-skeleton'

import '@/presentation/components/text-link.sass'
import './family-share-page.sass'
import './shared-link.sass'
import './family-share-page-skeleton.sass'

type SharedLinkSkeletonProps = {
  description: string
  hasQrCode?: boolean
  isMain?: boolean
  isPrivate?: boolean
  title: string
  url: string
}

/** A link this device holds, as its card draws it: every word and the address already known, its QR code a block. */
const SharedLinkSkeleton: React.FC<SharedLinkSkeletonProps> = ({
  description,
  hasQrCode = false,
  isMain = false,
  isPrivate = false,
  title,
  url
}) => {
  const translate = useTranslate()
  const canSend = canShareLinks()

  return (
    <div className={classNames('shared-link', isPrivate && 'private')}>
      <p className='shared-link-title'>
        {isPrivate ? <KeyIcon aria-hidden='true' /> : null}
        {title}
      </p>
      <p className='shared-link-description'>{description}</p>
      <p className='shared-link-address'>{url}</p>
      <div className='shared-link-actions'>
        {canSend ? (
          <Button isDisabled variant={isMain ? 'primary' : 'ghost'}>
            <ShareIcon aria-hidden='true' />
            {translate('familyShare.send')}
          </Button>
        ) : null}
        <Button isDisabled variant={isMain && !canSend ? 'primary' : 'ghost'}>
          <CopyIcon aria-hidden='true' />
          {translate('familyShare.copy')}
        </Button>
      </div>
      {hasQrCode ? <Bone className='shared-link-qr-bone' /> : null}
    </div>
  )
}

/** The ways to share the family while their page is on its way: the links this device holds, drawn from what it remembers, as the page lists them. */
export const FamilySharePageSkeleton: React.FC<{ familyId: FamilyId }> = ({
  familyId
}) => {
  const translate = useTranslate()
  const access = rememberedFamily(familyId)
  const { keys } = access
  const linkFor = (key: AccessKey): string =>
    familyLinkFor({ familyId, key, origin: pageOrigin() })

  return (
    <>
      <FamilyAppBarSkeleton familyId={familyId} />
      <div className='family-share-page'>
        <div className='family-share-head'>
          <p className='family-share-title'>{translate('familyShare.title')}</p>
          <p className='family-share-intro'>{translate('familyShare.intro')}</p>
        </div>
        {keys.contributor === undefined ? null : (
          <SharedLinkSkeleton
            description={translate('familyShare.familyLink.description')}
            hasQrCode
            isMain
            title={translate('familyShare.familyLink.title')}
            url={linkFor(keys.contributor)}
          />
        )}
        {keys.contributor === undefined &&
        strongestRole(access) === 'keeper' ? (
          <p className='family-share-unknown'>
            {translate('familyShare.familyLink.unknown')}{' '}
            <span className='text-link'>
              {translate('familyShare.familyLink.unknownAction')}
            </span>
          </p>
        ) : null}
        {keys.reader === undefined ? null : (
          <SharedLinkSkeleton
            description={translate('familyShare.readerLink.description')}
            hasQrCode
            isMain={keys.contributor === undefined}
            title={translate('familyShare.readerLink.title')}
            url={linkFor(keys.reader)}
          />
        )}
        {keys.keeper === undefined ? null : (
          <SharedLinkSkeleton
            description={translate('familyShare.keeperLink.description')}
            isPrivate
            title={translate('familyShare.keeperLink.title')}
            url={linkFor(keys.keeper)}
          />
        )}
        <Button isDisabled variant='link'>
          {translate('common.openTree')}
          <NextIcon aria-hidden='true' />
        </Button>
      </div>
    </>
  )
}

import type React from 'react'
import { useId } from 'react'

import { FAMILIES_STORAGE_KEY } from '@/features/family-access/family-access-storage'
import { TOOLS_DOCK_STORAGE_KEY } from '@/features/family-tree/tools-dock'
import { TextLink } from '@/presentation/components/text-link'
import { useLocale, useTranslate } from '@/presentation/i18n/i18n-context'
import { RichText } from '@/presentation/i18n/rich-text'
import { PHOTO_TONE_STORAGE_KEY } from '@/presentation/theme/photo-tone'
import { SHOWN_PHOTOS_STORAGE_KEY } from '@/presentation/theme/shown-photos'
import { THEME_STORAGE_KEY } from '@/presentation/theme/theme-store'

import {
  CNIL_COMPLAINT_HREF,
  HOST,
  LOG_RETENTION_DAYS,
  PUBLISHER
} from './legal-details'

import './legal-page.sass'

type LegalSectionProps = {
  children: React.ReactNode
  heading: string
}

const LegalSection: React.FC<LegalSectionProps> = ({ children, heading }) => {
  const headingId = useId()

  return (
    <section aria-labelledby={headingId} className='legal-section'>
      <h2 className='legal-heading' id={headingId}>
        {heading}
      </h2>
      {children}
    </section>
  )
}

const SERVER_RECORDS = ['people', 'photos', 'history', 'links'] as const

/**
 * The legal notice itself, the same for every visitor: the page shows it, and
 * its skeleton draws it whole while the page's code is on its way.
 */
export const LegalDocument: React.FC = () => {
  const translate = useTranslate()
  const locale = useLocale()
  const contactHref = PUBLISHER.contactHrefFor[locale]

  const contactLink = (children: string): React.ReactNode => (
    <TextLink href={contactHref}>{children}</TextLink>
  )
  const cnilLink = (children: string): React.ReactNode => (
    <TextLink href={CNIL_COMPLAINT_HREF}>{children}</TextLink>
  )

  return (
    <div className='legal-document'>
      <h1 className='legal-title'>{translate('legal.title')}</h1>
      <p className='legal-intro'>{translate('legal.intro')}</p>

      <LegalSection heading={translate('legal.publisher.heading')}>
        <p>
          <RichText
            parts={translate.rich('legal.publisher.body', {
              contact: contactLink,
              name: PUBLISHER.name
            })}
          />
        </p>
        <p>{translate('legal.publisher.address')}</p>
      </LegalSection>

      <LegalSection heading={translate('legal.host.heading')}>
        <p>{translate('legal.host.body')}</p>
        <address className='host-address'>
          {[HOST.name, ...HOST.addressLines].map((line) => (
            <span key={line}>{line}</span>
          ))}
        </address>
      </LegalSection>

      <LegalSection heading={translate('legal.server.heading')}>
        <p>{translate('legal.server.body')}</p>
        <ul className='legal-list'>
          {SERVER_RECORDS.map((record) => (
            <li key={record}>{translate(`legal.server.${record}`)}</li>
          ))}
        </ul>
        <p>{translate('legal.server.retention')}</p>
        <p>{translate('legal.server.bin')}</p>
        <p>{translate('legal.server.noExpiry')}</p>
        <p>{translate('legal.server.demo')}</p>
        <p>
          {translate('legal.server.logs', {
            days: String(LOG_RETENTION_DAYS)
          })}
        </p>
      </LegalSection>

      <LegalSection heading={translate('legal.people.heading')}>
        <p>{translate('legal.people.responsibility')}</p>
        <p>{translate('legal.people.readers')}</p>
        <p>
          <RichText
            parts={translate.rich('legal.people.removal', {
              contact: contactLink
            })}
          />
        </p>
        <p>{translate('legal.people.deletion')}</p>
      </LegalSection>

      <LegalSection heading={translate('legal.device.heading')}>
        <p>{translate('legal.device.body')}</p>
        <dl className='stored-keys'>
          <dt>
            <code>{THEME_STORAGE_KEY}</code>
          </dt>
          <dd>{translate('legal.device.theme')}</dd>
          <dt>
            <code>{PHOTO_TONE_STORAGE_KEY}</code>
          </dt>
          <dd>{translate('legal.device.photoTone')}</dd>
          <dt>
            <code>{SHOWN_PHOTOS_STORAGE_KEY}</code>
          </dt>
          <dd>{translate('legal.device.shownPhotos')}</dd>
          <dt>
            <code>{TOOLS_DOCK_STORAGE_KEY}</code>
          </dt>
          <dd>{translate('legal.device.toolsDock')}</dd>
          <dt>
            <code>{FAMILIES_STORAGE_KEY}</code>
          </dt>
          <dd>{translate('legal.device.families')}</dd>
        </dl>
      </LegalSection>

      <LegalSection heading={translate('legal.thirdParties.heading')}>
        <p>{translate('legal.thirdParties.body')}</p>
        <p>{translate('legal.thirdParties.sharing')}</p>
      </LegalSection>

      <LegalSection heading={translate('legal.measurement.heading')}>
        <p>{translate('legal.measurement.body')}</p>
      </LegalSection>

      <LegalSection heading={translate('legal.rights.heading')}>
        <p>
          <RichText
            parts={translate.rich('legal.rights.body', {
              contact: contactLink
            })}
          />
        </p>
        <p>
          <RichText
            parts={translate.rich('legal.rights.complaint', {
              authority: cnilLink
            })}
          />
        </p>
      </LegalSection>
    </div>
  )
}

import type React from 'react'

import { BoneLines } from '@/presentation/components/skeleton'
import { useTranslate } from '@/presentation/i18n/i18n-context'
import { SiteHeader } from '@/presentation/site-header'

import './legal-page.sass'

/** The headings of the legal notice above the screen's fold, each over the lines it holds. */
const FIRST_SECTIONS = [
  { heading: 'legal.publisher.heading', lines: 4 },
  { heading: 'legal.host.heading', lines: 5 },
  { heading: 'legal.server.heading', lines: 6 }
] as const

/** The legal notice while its page is on its way: its title and first headings, their paragraphs as lines. */
export const LegalPageSkeleton: React.FC = () => {
  const translate = useTranslate()

  return (
    <>
      <SiteHeader />
      <div className='legal-page'>
        <div className='legal-document'>
          <p className='legal-title'>{translate('legal.title')}</p>
          <p className='legal-intro'>{translate('legal.intro')}</p>
          {FIRST_SECTIONS.map(({ heading, lines }) => (
            <div className='legal-section' key={heading}>
              <p className='legal-heading'>{translate(heading)}</p>
              <p>
                <BoneLines count={lines} />
              </p>
            </div>
          ))}
        </div>
      </div>
    </>
  )
}

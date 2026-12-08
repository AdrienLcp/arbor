import type React from 'react'

import { SiteHeader } from '@/presentation/site-header'

import { LegalDocument } from './legal-document'

import './legal-page.sass'

/** The legal notice while its page is on its way: the notice itself, the same for everyone, drawn whole where the page will stand. */
export const LegalPageSkeleton: React.FC = () => (
  <>
    <SiteHeader />
    <div className='legal-page'>
      <LegalDocument />
    </div>
  </>
)

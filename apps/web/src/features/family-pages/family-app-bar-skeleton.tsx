import type React from 'react'

import type { FamilyId } from '@arbor/protocol/access'

import { rememberedFamily } from '@/features/family-access/remembered-families'
import { HomeIcon, MenuIcon, PrintIcon } from '@/presentation/components/icons'
import { FOLDED_BAR_SCREEN } from '@/presentation/components/phone-screen'
import { Bone } from '@/presentation/components/skeleton'
import { TreeMark } from '@/presentation/components/tree-mark'
import { useMediaQuery } from '@/presentation/components/use-media-query'
import { useTranslate } from '@/presentation/i18n/i18n-context'

import '@/presentation/components/button.sass'
import './family-app-bar.sass'
import './family-app-bar-skeleton.sass'

type BarButtonBoneProps = {
  Icon: React.FC<React.SVGProps<SVGSVGElement>>
  label: string
}

/** One of the bar's buttons, out of reach while its page is on its way. */
export const BarButtonBone: React.FC<BarButtonBoneProps> = ({
  Icon,
  label
}) => (
  <span className='button quiet'>
    <Icon aria-hidden='true' />
    <span className='family-bar-action-label'>{label}</span>
  </span>
)

type FamilyAppBarSkeletonProps = {
  familyId: FamilyId
  search?: React.ReactNode
  tools?: React.ReactNode
}

/** The family's bar while its page is on its way, under the name this device remembers. */
export const FamilyAppBarSkeleton: React.FC<FamilyAppBarSkeletonProps> = ({
  familyId,
  search,
  tools
}) => {
  const translate = useTranslate()
  const isFolded = useMediaQuery(FOLDED_BAR_SCREEN)
  const { name } = rememberedFamily(familyId)

  return (
    <header className='family-app-bar'>
      <span className='button quiet family-bar-home'>
        <HomeIcon aria-hidden='true' />
        <span className='family-bar-action-label'>
          {translate('familyBar.home')}
        </span>
      </span>
      <span className='button quiet family-bar-name'>
        <TreeMark />
        {name === null ? (
          <Bone className='family-bar-name-bone' />
        ) : (
          <span className='family-bar-name-text'>{name}</span>
        )}
      </span>
      {search}
      <span className='family-bar-actions'>
        {isFolded ? null : (
          <>
            {tools}
            <BarButtonBone
              Icon={PrintIcon}
              label={translate('familyBar.print')}
            />
          </>
        )}
        <BarButtonBone Icon={MenuIcon} label={translate('familyBar.menu')} />
      </span>
    </header>
  )
}

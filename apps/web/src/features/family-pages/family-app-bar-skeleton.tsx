import { classNames } from '@adrienlcp/react'
import type React from 'react'

import type { FamilyId } from '@arbor/protocol/access'

import { strongestRole } from '@/features/family-access/family-access'
import { rememberedFamily } from '@/features/family-access/remembered-families'
import { MoreIcon } from '@/presentation/components/icons'
import { Bone } from '@/presentation/components/skeleton'
import { TreeMark } from '@/presentation/components/tree-mark'
import { useTranslate } from '@/presentation/i18n/i18n-context'

import { barActionsFor } from './family-app-bar'

import '@/presentation/components/button.sass'
import './family-app-bar.sass'
import './family-app-bar-skeleton.sass'

/** The family's bar while its page is on its way: the name this device remembers, and the actions every role has until it knows its own. */
export const FamilyAppBarSkeleton: React.FC<{ familyId: FamilyId }> = ({
  familyId
}) => {
  const translate = useTranslate()
  const remembered = rememberedFamily(familyId)
  const actions = barActionsFor({
    familyId,
    role: strongestRole(remembered) ?? 'reader'
  })

  return (
    <header className='family-app-bar'>
      <span className='button quiet family-bar-name'>
        <TreeMark />
        {remembered.name === null ? (
          <Bone className='family-bar-name-bone' />
        ) : (
          <span className='family-bar-name-text'>{remembered.name}</span>
        )}
      </span>
      <span className='family-bar-actions'>
        {actions.map(({ Icon, isFoldedOnPhone, key }) => (
          <span
            className={classNames(
              'button quiet',
              isFoldedOnPhone && 'family-bar-folded'
            )}
            key={key}
          >
            <Icon aria-hidden='true' />
            <span className='family-bar-action-label'>
              {translate(`familyBar.${key}`)}
            </span>
          </span>
        ))}
        <span className='button quiet family-bar-more'>
          <MoreIcon aria-hidden='true' />
        </span>
      </span>
    </header>
  )
}

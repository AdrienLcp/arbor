import type React from 'react'
import { MenuItem, MenuSection } from 'react-aria-components'

import { whoAmIPathFor } from '@/infrastructure/router/navigation'
import { PersonIcon } from '@/presentation/components/icons'
import { useTranslate } from '@/presentation/i18n/i18n-context'

import { useOpenFamily } from './family-loader'
import { useMeLine } from './use-me-line'
import { useWhoAmI } from './who-am-i-provider'

/** Who the visitor said they are, and the way to say it or change it; for a reader, that they only look. */
export const MeMenuSection: React.FC = () => {
  const translate = useTranslate()
  const { familyId } = useOpenFamily()
  const { ask } = useWhoAmI()
  const line = useMeLine()

  if (line.kind === 'reader') {
    return (
      <MenuSection className='family-bar-menu-section'>
        <MenuItem className='family-bar-menu-item' id='me' isDisabled>
          <PersonIcon aria-hidden='true' />
          {translate('me.reader')}
        </MenuItem>
      </MenuSection>
    )
  }

  const hasSaid = line.kind === 'said'
  const sentence = hasSaid ? line.sentence : translate('me.nobody')

  return (
    <MenuSection className='family-bar-menu-section'>
      <MenuItem
        className='family-bar-menu-item'
        href={hasSaid ? whoAmIPathFor(familyId) : undefined}
        id='me'
        onAction={hasSaid ? undefined : ask}
        textValue={hasSaid ? sentence : translate('me.tell')}
      >
        <PersonIcon aria-hidden='true' />
        <span className='family-bar-menu-item-text'>
          <span>{sentence}</span>
          <span className='family-bar-menu-item-hint'>
            {translate(hasSaid ? 'me.change' : 'me.tell')}
          </span>
        </span>
      </MenuItem>
    </MenuSection>
  )
}

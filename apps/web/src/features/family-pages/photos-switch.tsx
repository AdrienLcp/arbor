import type React from 'react'
import { MenuItem, MenuSection, ToggleButton } from 'react-aria-components'

import { CheckIcon, PhotoIcon } from '@/presentation/components/icons'
import { WithTooltip } from '@/presentation/components/with-tooltip'
import { useTranslate } from '@/presentation/i18n/i18n-context'

type PhotosSwitchProps = {
  isOn: boolean
  onChange: (isOn: boolean) => void
}

/** Shows the photos on the stickers, or hides them so the tree takes less room. */
export const PhotosSwitch: React.FC<PhotosSwitchProps> = ({
  isOn,
  onChange
}) => {
  const translate = useTranslate()

  return (
    <WithTooltip
      label={translate(isOn ? 'tree.photos.hide' : 'tree.photos.show')}
      placement='bottom'
    >
      <ToggleButton
        className='button quiet photos-switch'
        isSelected={isOn}
        onChange={onChange}
      >
        <PhotoIcon aria-hidden='true' />
        <span className='family-bar-action-label'>
          {translate('tree.photos.label')}
        </span>
      </ToggleButton>
    </WithTooltip>
  )
}

/** The same switch as a row of a phone's menu. */
export const PhotosMenuSection: React.FC<PhotosSwitchProps> = ({
  isOn,
  onChange
}) => {
  const translate = useTranslate()

  return (
    <MenuSection
      aria-label={translate('tree.photos.label')}
      className='family-bar-menu-section'
      onSelectionChange={() => onChange(!isOn)}
      selectedKeys={isOn ? ['photos'] : []}
      selectionMode='multiple'
    >
      <MenuItem className='family-bar-menu-item' id='photos'>
        <CheckIcon aria-hidden='true' className='family-bar-menu-tick' />
        {translate('tree.photos.show')}
      </MenuItem>
    </MenuSection>
  )
}

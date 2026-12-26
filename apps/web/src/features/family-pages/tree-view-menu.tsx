import type React from 'react'
import {
  Button,
  Header,
  Menu,
  MenuItem,
  MenuSection,
  MenuTrigger,
  Popover
} from 'react-aria-components'

import {
  CheckIcon,
  ChooseIcon,
  LookIcon,
  OpenListIcon
} from '@/presentation/components/icons'
import { useTranslate } from '@/presentation/i18n/i18n-context'

export type TreeArrangement = 'free' | 'tidy'

type TreeViewSectionsProps<View extends string> = {
  /** How the whole family is laid out; `null` in a view that is always tidy. */
  arrangement: TreeArrangement | null
  onArrangementChange: (arrangement: TreeArrangement) => void
  /** Opens "Choose who to show". */
  onChoose: () => void
  onViewChange: (view: View) => void
  view: View
  viewOptions: readonly { label: string; value: View }[]
}

/** The ways to show the tree, and who to show on it. */
export const TreeViewSections = <View extends string>({
  arrangement,
  onArrangementChange,
  onChoose,
  onViewChange,
  view,
  viewOptions
}: TreeViewSectionsProps<View>): React.ReactNode => {
  const translate = useTranslate()
  const arrangements = [
    { label: translate('tree.arrange.tidyChoice'), value: 'tidy' },
    { label: translate('tree.arrange.free'), value: 'free' }
  ] as const

  return (
    <>
      <MenuSection
        className='family-bar-menu-section'
        disallowEmptySelection
        onSelectionChange={(keys) => {
          const [picked] = keys
          const option = viewOptions.find(({ value }) => value === picked)
          if (option !== undefined) onViewChange(option.value)
        }}
        selectedKeys={[view]}
        selectionMode='single'
      >
        <Header className='family-bar-menu-header'>
          {translate('tree.scope.label')}
        </Header>
        {viewOptions.map(({ label, value }) => (
          <MenuItem className='family-bar-menu-item' id={value} key={value}>
            <CheckIcon aria-hidden='true' className='family-bar-menu-tick' />
            {label}
          </MenuItem>
        ))}
      </MenuSection>
      <MenuSection
        className='family-bar-menu-section'
        disallowEmptySelection
        onSelectionChange={(keys) => {
          const [picked] = keys
          const option = arrangements.find(({ value }) => value === picked)
          if (option !== undefined) onArrangementChange(option.value)
        }}
        selectedKeys={arrangement === null ? [] : [arrangement]}
        selectionMode='single'
      >
        <Header className='family-bar-menu-header'>
          {translate('tree.arrange.label')}
        </Header>
        {arrangements.map(({ label, value }) => (
          <MenuItem className='family-bar-menu-item' id={value} key={value}>
            <CheckIcon aria-hidden='true' className='family-bar-menu-tick' />
            {label}
          </MenuItem>
        ))}
      </MenuSection>
      <MenuSection className='family-bar-menu-section'>
        <MenuItem
          className='family-bar-menu-item'
          id='choose'
          onAction={onChoose}
        >
          <ChooseIcon aria-hidden='true' />
          {translate('tree.choose.action')}
        </MenuItem>
      </MenuSection>
    </>
  )
}

/** The bar's button naming the view of the tree, over the menu of the others. */
export const TreeViewMenu = <View extends string>(
  props: TreeViewSectionsProps<View>
): React.ReactNode => {
  const translate = useTranslate()
  const label = translate('tree.scope.label')
  const current = props.viewOptions.find(({ value }) => value === props.view)

  return (
    <MenuTrigger>
      <Button
        aria-label={[label, current?.label].join(', ')}
        className='button quiet tree-view-open'
      >
        <LookIcon aria-hidden='true' />
        <span className='tree-view-label'>{label}</span>
        <span className='tree-view-name'>{current?.label}</span>
        <OpenListIcon aria-hidden='true' className='tree-view-chevron' />
      </Button>
      <Popover className='family-bar-menu-popover' placement='bottom start'>
        <Menu className='family-bar-menu'>
          <TreeViewSections {...props} />
        </Menu>
      </Popover>
    </MenuTrigger>
  )
}

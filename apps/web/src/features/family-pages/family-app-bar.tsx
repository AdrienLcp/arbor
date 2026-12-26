import type React from 'react'
import {
  Button,
  Menu,
  MenuItem,
  MenuSection,
  MenuTrigger,
  Popover
} from 'react-aria-components'

import type { FamilyId, Role } from '@arbor/protocol/access'

import {
  familyBinPathFor,
  familyHistoryPathFor,
  familyPathFor,
  familyPrintPathFor,
  familySettingsPathFor,
  familySharePathFor,
  paths
} from '@/infrastructure/router/navigation'
import { ButtonLink } from '@/presentation/components/button-link'
import {
  BinIcon,
  BookIcon,
  HistoryIcon,
  HomeIcon,
  MenuIcon,
  PrintIcon,
  SettingsIcon,
  ShareIcon
} from '@/presentation/components/icons'
import { FOLDED_BAR_SCREEN } from '@/presentation/components/phone-screen'
import { TreeMark } from '@/presentation/components/tree-mark'
import { useMediaQuery } from '@/presentation/components/use-media-query'
import { useTranslate } from '@/presentation/i18n/i18n-context'

import { useOpenFamily } from './family-loader'
import { MeMenuSection } from './me-menu-section'

import './family-app-bar.sass'

type MenuPage = {
  href: string
  Icon: React.FC<React.SVGProps<SVGSVGElement>>
  key: 'bin' | 'history' | 'settings' | 'share'
}

/** The pages the menu leads to: what changed and the bin only for whoever may edit. */
const menuPagesFor = ({
  familyId,
  role
}: {
  familyId: FamilyId
  role: Role
}): readonly MenuPage[] => [
  { href: familySharePathFor(familyId), Icon: ShareIcon, key: 'share' },
  ...(role === 'reader'
    ? []
    : ([
        {
          href: familyHistoryPathFor({ familyId }),
          Icon: HistoryIcon,
          key: 'history'
        },
        { href: familyBinPathFor(familyId), Icon: BinIcon, key: 'bin' }
      ] as const)),
  {
    href: familySettingsPathFor(familyId),
    Icon: SettingsIcon,
    key: 'settings'
  }
]

type FamilyAppBarProps = {
  /** Sections that open the menu on a phone held upright, where the bar has no room for the page's tools. */
  phoneMenuSections?: React.ReactNode
  /** What the page is there to do, last on the bar: adding someone to the tree. */
  primaryAction?: React.ReactNode
  /** The page's search, beside the family's name; on a phone held upright, a line of its own under it. */
  search?: React.ReactNode
  /** The page's own tools, before printing. */
  tools?: React.ReactNode
}

/** The one line over every page of an open family: the way home to every tree, its name, back to its tree, the page's search and tools, printing, and a menu for everything else, the legal notice included. */
export const FamilyAppBar: React.FC<FamilyAppBarProps> = ({
  phoneMenuSections,
  primaryAction,
  search,
  tools
}) => {
  const translate = useTranslate()
  const { family, familyId } = useOpenFamily()
  const isFolded = useMediaQuery(FOLDED_BAR_SCREEN)
  const printPath = familyPrintPathFor(familyId)

  return (
    <header className='family-app-bar'>
      <ButtonLink className='family-bar-home' href={paths.home} variant='quiet'>
        <HomeIcon aria-hidden='true' />
        <span className='family-bar-action-label'>
          {translate('familyBar.home')}
        </span>
      </ButtonLink>
      <ButtonLink
        className='family-bar-name'
        href={familyPathFor(familyId)}
        variant='quiet'
      >
        <TreeMark />
        <span className='family-bar-name-text'>{family.settings.name}</span>
      </ButtonLink>
      {search}
      <nav
        aria-label={translate('familyBar.label')}
        className='family-bar-actions'
      >
        {isFolded ? null : (
          <>
            {tools}
            <ButtonLink href={printPath} variant='quiet'>
              <PrintIcon aria-hidden='true' />
              <span className='family-bar-action-label'>
                {translate('familyBar.print')}
              </span>
            </ButtonLink>
          </>
        )}
        <MenuTrigger>
          <Button className='button quiet'>
            <MenuIcon aria-hidden='true' />
            <span className='family-bar-action-label'>
              {translate('familyBar.menu')}
            </span>
          </Button>
          <Popover className='family-bar-menu-popover' placement='bottom end'>
            <Menu className='family-bar-menu'>
              {isFolded ? phoneMenuSections : null}
              <MenuSection className='family-bar-menu-section'>
                {isFolded ? (
                  <MenuItem
                    className='family-bar-menu-item'
                    href={printPath}
                    id='print'
                  >
                    <PrintIcon aria-hidden='true' />
                    {translate('familyBar.print')}
                  </MenuItem>
                ) : null}
                {menuPagesFor({ familyId, role: family.role }).map(
                  ({ href, Icon, key }) => (
                    <MenuItem
                      className='family-bar-menu-item'
                      href={href}
                      id={key}
                      key={key}
                    >
                      <Icon aria-hidden='true' />
                      {translate(`familyBar.${key}`)}
                    </MenuItem>
                  )
                )}
              </MenuSection>
              <MeMenuSection />
              <MenuSection className='family-bar-menu-section'>
                <MenuItem
                  className='family-bar-menu-item'
                  href={paths.legal}
                  id='legal'
                >
                  <BookIcon aria-hidden='true' />
                  {translate('footer.legal')}
                </MenuItem>
              </MenuSection>
            </Menu>
          </Popover>
        </MenuTrigger>
        {primaryAction}
      </nav>
    </header>
  )
}

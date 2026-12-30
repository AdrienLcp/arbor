import type React from 'react'

import { useChildPage } from '@/infrastructure/router/navigation'

import { useFamilyRouteData } from './family-loader'
import { FamilyUnreachableScreen } from './family-unreachable-screen'
import { HiddenPeopleProvider } from './hidden-people-provider'
import { InkPreviewProvider } from './ink-preview-provider'
import { LinkRefusedScreen } from './link-refused-screen'
import { WhoAmIProvider } from './who-am-i-provider'

/** Every page of a family, once the family let this device in. */
export const FamilyLayout: React.FC = () => {
  const family = useFamilyRouteData()
  const page = useChildPage()

  switch (family.status) {
    case 'open':
      return (
        <WhoAmIProvider key={family.familyId}>
          <HiddenPeopleProvider>
            <InkPreviewProvider>{page}</InkPreviewProvider>
          </HiddenPeopleProvider>
        </WhoAmIProvider>
      )
    case 'keyless':
      return <LinkRefusedScreen reason='keyless' />
    case 'refused':
      return <LinkRefusedScreen reason='refused' />
    case 'unreachable':
      return <FamilyUnreachableScreen />
    default:
      return family satisfies never
  }
}

import { openedAddress, showFragmentInAddress } from '@/infrastructure/browser'

import { receivedLinkAt } from './received-link'
import { receiveFamilyLink, rememberedFamily } from './remembered-families'

/**
 * A family link carries its key in the fragment: a key this device does not
 * hold yet moves to its memory and leaves the address bar until the family
 * accepts it. Says whether there was one.
 */
export const adoptFamilyLink = (): boolean => {
  const link = receivedLinkAt(openedAddress())

  if (
    link === null ||
    Object.values(rememberedFamily(link.familyId).keys).includes(link.key)
  ) {
    return false
  }

  receiveFamilyLink(link)
  showFragmentInAddress(null)

  return true
}

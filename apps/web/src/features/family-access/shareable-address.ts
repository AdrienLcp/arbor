import {
  dropCanonicalAddress,
  openedAddress,
  showFragmentInAddress
} from '@/infrastructure/browser'
import { familyIdInPath } from '@/infrastructure/router/navigation'

import { shareableKey } from './family-access'
import { rememberedFamily } from './remembered-families'

/** People share a page by copying its address: a family page's carries the key that opens it, on any device. */
export const keepAddressShareable = (): void => {
  const familyId = familyIdInPath(openedAddress().pathname)

  if (familyId !== null) {
    showFragmentInAddress(shareableKey(rememberedFamily(familyId)))
    dropCanonicalAddress()
  }
}

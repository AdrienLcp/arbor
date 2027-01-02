import 'temporal-polyfill/global'

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router'

import { adoptFamilyLink } from '@/features/family-access/adopt-family-link'
import { watchRememberedFamilies } from '@/features/family-access/remembered-families'
import { keepAddressShareable } from '@/features/family-access/shareable-address'
import { watchAddressFragment } from '@/infrastructure/browser'
import { routes } from '@/infrastructure/router/routes'
import { AppProviders } from '@/presentation/app-providers'
import { applyPhotoTone } from '@/presentation/theme/photo-tone'
import { applyPhotosShown } from '@/presentation/theme/shown-photos'

import '@/presentation/styles/globals.sass'

const container = document.getElementById('root')

if (container === null) {
  throw new Error('Missing #root in index.html')
}

applyPhotoTone()
applyPhotosShown()
adoptFamilyLink()
keepAddressShareable()

const router = createBrowserRouter(routes)

const followAddress = (): void => {
  if (adoptFamilyLink()) {
    // The router may still be settling the navigation that brought the link.
    queueMicrotask(() => void router.revalidate())
  }
  keepAddressShareable()
}

// Both: the router hears of a link pasted over the open page before `hashchange` does.
router.subscribe(followAddress)
watchAddressFragment(followAddress)
watchRememberedFamilies(keepAddressShareable)

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('/sw.js')
  })
}

createRoot(container).render(
  <StrictMode>
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>
  </StrictMode>
)

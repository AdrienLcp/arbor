import { Result } from '@adrienlcp/result'

export { copyText, reloadPage, selectContents } from '@adrienlcp/browser'

/** Whether the device has a share sheet — WhatsApp, SMS, mail — a link can be handed to. */
export const canShareLinks = (): boolean =>
  typeof navigator.share === 'function'

/** Opens the device's share sheet on a link, with the words to send it with; fails where there is none, or when the person closes it. */
export const shareLink = async (link: {
  text?: string
  title: string
  url: string
}): Promise<Result<void, 'closed' | 'unavailable'>> => {
  if (!canShareLinks()) {
    return Result.failure('unavailable')
  }

  try {
    await navigator.share(link)
    return Result.success()
  } catch {
    return Result.failure('closed')
  }
}

/** Where the app is served from, the start of every link it hands out. */
export const pageOrigin = (): string => window.location.origin

/** The reader's languages in order of preference: the interface language and the shape of numbers and dates. */
export const preferredLanguages = (): readonly string[] => navigator.languages

/** Screen readers and hyphenation follow the language the page is actually written in. */
export const setDocumentLanguage = (locale: string): void => {
  document.documentElement.lang = locale
}

/**
 * Brings the page back to its top at once. Before the cross-fade into the tree:
 * Chromium's GPU process crashes when a page scrolled down fades into one held
 * to the viewport, which gives up its scrollbar gutter.
 */
export const scrollPageToTop = (): void => {
  window.scrollTo(0, 0)
}

/** The mark an end-to-end journey waits for before it acts: React has taken over the page. */
export const markAppHydrated = (): void => {
  document.documentElement.dataset.hydrated = ''
}

/** The address the page was opened at: its path and its fragment, without the `#`. */
export const openedAddress = (): { fragment: string; pathname: string } => ({
  fragment: window.location.hash.slice(1),
  pathname: window.location.pathname
})

/** Puts `fragment` in the address bar in place of the one there, `null` for none, without a reload or a new history entry. */
export const showFragmentInAddress = (fragment: string | null): void => {
  const { hash, pathname, search } = window.location
  const shownHash = fragment === null ? '' : `#${fragment}`

  if (hash !== shownHash) {
    window.history.replaceState(
      window.history.state,
      '',
      `${pathname}${search}${shownHash}`
    )
  }
}

/** Takes out the canonical address, the home page's: a phone's browser shares it in place of the page on screen. */
export const dropCanonicalAddress = (): void => {
  document.querySelector('link[rel="canonical"]')?.remove()
}

/** Calls `onChange` when only the fragment changes — a link to the open page pasted in the address bar, which loads nothing. */
export const watchAddressFragment = (onChange: () => void): void => {
  window.addEventListener('hashchange', onChange)
}

/** Hands a file the app made — a PDF, a picture — to the browser to save, under `name`. */
export const saveFile = (file: Blob, name: string): void => {
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 0)
}

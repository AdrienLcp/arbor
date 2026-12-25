/** Named on the legal page, which lists what the device keeps. */
export const SHOWN_PHOTOS_STORAGE_KEY = 'arbor:shown-photos'

/** Whether this device shows the photos on the stickers; hidden until the visitor asks for them, so the cards take less room. */
export const arePhotosShown = (): boolean =>
  localStorage.getItem(SHOWN_PHOTOS_STORAGE_KEY) === 'yes'

export const rememberPhotosShown = (areShown: boolean): void =>
  localStorage.setItem(SHOWN_PHOTOS_STORAGE_KEY, areShown ? 'yes' : 'no')

/** Read by `_sticker-photo.sass`: every sticker drops its art, initials included, while the photos are hidden. */
export const applyPhotosShown = (
  areShown: boolean = arePhotosShown()
): void => {
  document.documentElement.toggleAttribute('data-photos-shown', areShown)
}

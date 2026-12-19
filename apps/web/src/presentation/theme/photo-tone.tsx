import type React from 'react'
import { useState } from 'react'

import { Radio, RadioGroup } from '@/presentation/components/radio-group'
import { useTranslate } from '@/presentation/i18n/i18n-context'

/** Named on the legal page, which lists what the device keeps. */
export const PHOTO_TONE_STORAGE_KEY = 'arbor:photo-tone'

const PHOTO_TONES = ['grey', 'colour'] as const
type PhotoTone = (typeof PHOTO_TONES)[number]

const isPhotoTone = (value: string | null): value is PhotoTone =>
  PHOTO_TONES.some((tone) => tone === value)

const storedPhotoTone = (): PhotoTone => {
  const stored = localStorage.getItem(PHOTO_TONE_STORAGE_KEY)
  return isPhotoTone(stored) ? stored : 'colour'
}

/** Read by `_sticker-photo.sass`: the photos on stickers keep their colours unless the device chose greyscale. */
export const applyPhotoTone = (tone: PhotoTone = storedPhotoTone()): void => {
  document.documentElement.dataset.photoTone = tone
}

/** The photo's own colours (the default), or greyscale like the halftone it covers, for this device. */
export const PhotoToneSwitch: React.FC = () => {
  const translate = useTranslate()
  const [tone, setTone] = useState(storedPhotoTone)

  return (
    <RadioGroup
      label={translate('theme.photos.label')}
      onChange={(value) => {
        if (!isPhotoTone(value)) return
        localStorage.setItem(PHOTO_TONE_STORAGE_KEY, value)
        applyPhotoTone(value)
        setTone(value)
      }}
      value={tone}
    >
      <Radio value='grey'>{translate('theme.photos.grey')}</Radio>
      <Radio value='colour'>{translate('theme.photos.colour')}</Radio>
    </RadioGroup>
  )
}

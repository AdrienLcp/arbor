import { composeClassName } from '@adrienlcp/react-aria'
import type React from 'react'
import {
  Slider as AriaSlider,
  type SliderProps as AriaSliderProps,
  Label,
  SliderThumb,
  SliderTrack
} from 'react-aria-components'

import './slider.sass'

export type SliderProps = Omit<AriaSliderProps<number>, 'children'> & {
  label: string
}

/** One value along a track, pulled by a thumb a finger can hold. */
export const Slider: React.FC<SliderProps> = ({
  className,
  label,
  ...props
}) => (
  <AriaSlider {...props} className={composeClassName(className, 'slider')}>
    <Label className='slider-label'>{label}</Label>
    <SliderTrack className='slider-track'>
      {({ state }) => (
        <>
          <span
            aria-hidden='true'
            className='slider-fill'
            style={{ '--fill': String(state.getThumbPercent(0)) }}
          />
          <SliderThumb className='slider-thumb' />
        </>
      )}
    </SliderTrack>
  </AriaSlider>
)

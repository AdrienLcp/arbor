import type React from 'react'

import { Bone } from '@/presentation/components/skeleton'

import './person-line.sass'
import './person-line-skeleton.sass'

/** A person's line still on its way: their sticker, their name and their years as blocks. */
export const PersonLineSkeleton: React.FC = () => (
  <span className='person-line'>
    <Bone className='person-line-sticker-bone' />
    <span className='person-line-text'>
      <span className='person-line-name'>
        <Bone className='line person-line-name-bone' />
      </span>
      <span className='person-line-years'>
        <Bone className='line person-line-years-bone' />
      </span>
    </span>
  </span>
)

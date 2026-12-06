import type React from 'react'

import type { FamilyId } from '@arbor/protocol/access'

import { rememberedFamily } from '@/features/family-access/remembered-families'
import { Button } from '@/presentation/components/button'
import { LookIcon, PersonIcon } from '@/presentation/components/icons'
import { Bone, countTo, FieldBone } from '@/presentation/components/skeleton'
import { TreeMark } from '@/presentation/components/tree-mark'
import { useTranslate } from '@/presentation/i18n/i18n-context'

import { PersonLineSkeleton } from './person-line-skeleton'

import './who-am-i-choices.sass'
import './who-am-i-page.sass'
import './who-am-i-page-skeleton.sass'

const LINE_COUNT = 6

/** "Who are you?" while its page is on its way: the family's remembered name, the question, and the people as blocks. */
export const WhoAmIPageSkeleton: React.FC<{ familyId: FamilyId }> = ({
  familyId
}) => {
  const translate = useTranslate()
  const { name } = rememberedFamily(familyId)

  return (
    <div className='who-am-i-page'>
      <div className='who-am-i-head'>
        <p className='who-am-i-family'>
          <TreeMark />
          {name ?? <Bone className='line who-am-i-family-bone' />}
        </p>
        <p className='who-am-i-title'>{translate('whoAmI.title')}</p>
      </div>
      <div className='who-am-i-choices'>
        <FieldBone label={translate('whoAmI.search.label')} />
        <ul className='who-am-i-people'>
          {countTo(LINE_COUNT).map((line) => (
            <li key={line}>
              <span className='button quiet who-am-i-person'>
                <PersonLineSkeleton />
              </span>
            </li>
          ))}
        </ul>
        <div className='who-am-i-others'>
          <Button isBlock isDisabled variant='ghost'>
            <PersonIcon aria-hidden='true' />
            {translate('whoAmI.notInTree.action')}
          </Button>
          <Button isDisabled variant='link'>
            <LookIcon aria-hidden='true' />
            {translate('whoAmI.onlooker')}
          </Button>
        </div>
      </div>
    </div>
  )
}

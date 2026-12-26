import type React from 'react'
import { useEffect, useEffectEvent } from 'react'
import { Dialog, DialogTrigger, Popover } from 'react-aria-components'

import type { Person } from '@arbor/protocol/person'

import { EditFailureNotice } from '@/features/family-edits/edit-failure-notice'
import { personUpdate } from '@/features/family-edits/person-update'
import { useFamilyEdit } from '@/features/family-edits/use-family-edit'
import { useInkPreview } from '@/features/family-pages/ink-preview-provider'
import { useFamilyInks } from '@/features/family-pages/use-family-inks'
import { personName } from '@/features/people/person-name'
import { Button } from '@/presentation/components/button'
import { useTranslate } from '@/presentation/i18n/i18n-context'

import { InkPicker } from './ink-picker'

import './ink-action.sass'

/** The colour of a person's sticker, in the head of their sheet: the tree wears it while it is picked, and closing the picker records it. */
export const InkAction: React.FC<{ person: Person }> = ({ person }) => {
  const translate = useTranslate()
  const edit = useFamilyEdit()
  const { lastTried, stopTrying, tryInk } = useInkPreview()
  const wornInk = useFamilyInks().get(person.id)

  const stopPreviewing = useEffectEvent(stopTrying)
  useEffect(() => {
    if (edit.failure !== null) stopPreviewing()
  }, [edit.failure])
  useEffect(() => () => stopPreviewing(), [])

  if (!edit.canEdit || wornInk === undefined) return null

  const record = () => {
    const ink = lastTried()
    if (ink === undefined) return
    const update = personUpdate(person, { ink })
    if (update === null) stopTrying()
    else edit.save([update], stopTrying)
  }

  return (
    <>
      <DialogTrigger
        onOpenChange={(isOpen) => {
          if (isOpen) edit.dismissFailure()
          else record()
        }}
      >
        <Button className='ink-open' isPending={edit.isPending} variant='ghost'>
          <span aria-hidden='true' className='ink-open-swatch' />
          {translate('sheet.ink.open')}
        </Button>
        <Popover className='ink-popover' offset={6} placement='bottom end'>
          <Dialog
            aria-label={translate('sheet.ink.title', {
              name: personName(person) ?? translate('common.unnamedPerson')
            })}
            className='ink-dialog'
          >
            {({ close }) => (
              <InkPicker
                onChange={(ink) => tryInk(person.id, ink)}
                onDone={close}
                person={person}
              />
            )}
          </Dialog>
        </Popover>
      </DialogTrigger>
      {edit.failure === null ? null : (
        <EditFailureNotice failure={edit.failure} />
      )}
    </>
  )
}

import type React from 'react'

import type { Person } from '@arbor/protocol/person'
import type { Photo } from '@arbor/protocol/photo'

import { EditFailureNotice } from '@/features/family-edits/edit-failure-notice'
import type { FamilyEdit } from '@/features/family-edits/use-family-edit'
import { Button } from '@/presentation/components/button'
import { FormDialog } from '@/presentation/components/form-dialog'
import { BinIcon, FrameIcon, PersonIcon } from '@/presentation/components/icons'
import { useTranslate } from '@/presentation/i18n/i18n-context'

import { photoRemovalOperations, portraitOperation } from './photo-addition'
import { PortraitFraming } from './portrait-framing'
import { usePhotoUrl } from './use-photo-url'

import './photo-viewer.sass'

type PhotoViewerProps = {
  canEdit: boolean
  edit: FamilyEdit
  /** Whether the portrait's framing shows in place of the photo. */
  isFraming: boolean
  name: string
  onClose: () => void
  onFraming: (isFraming: boolean) => void
  person: Person
  /** The photo shown; `null` when the viewer is closed. */
  photo: Photo | null
}

const PhotoImage: React.FC<{ photo: Photo }> = ({ photo }) => {
  const url = usePhotoUrl(photo.id, 'full')
  return (
    <div className='photo-viewer-frame'>
      {url === null ? null : (
        <img alt={photo.caption} className='photo-viewer-image' src={url} />
      )}
    </div>
  )
}

/** One photo at full size, its caption, and the ways to put it on the person's sticker, frame it there, or remove it (undone from the history). */
export const PhotoViewer: React.FC<PhotoViewerProps> = ({
  canEdit,
  edit,
  isFraming,
  name,
  onClose,
  onFraming,
  person,
  photo
}) => {
  const translate = useTranslate()
  const close = () => {
    edit.dismissFailure()
    onClose()
  }
  const toPortrait = photo === null ? null : portraitOperation(person, photo.id)

  return (
    <FormDialog
      closeLabel={translate('photos.close')}
      isOpen={photo !== null}
      isPending={edit.isPending}
      onClose={close}
      title={
        photo === null || photo.caption === ''
          ? translate('photos.untitled', { name })
          : photo.caption
      }
    >
      {photo === null ? null : isFraming ? (
        <PortraitFraming
          edit={edit}
          key='framing'
          onDone={() => onFraming(false)}
          photo={photo}
        />
      ) : (
        <div className='photo-viewer' key='photo'>
          <PhotoImage photo={photo} />
          {edit.failure === null ? null : (
            <EditFailureNotice failure={edit.failure} />
          )}
          {canEdit && toPortrait !== null ? (
            <Button
              isBlock
              isPending={edit.isPending}
              // Its framing comes next: the sticker shows it at once.
              onPress={() => edit.save([toPortrait], () => onFraming(true))}
            >
              <PersonIcon aria-hidden='true' />
              {translate('photos.makePortrait')}
            </Button>
          ) : null}
          {canEdit && toPortrait === null ? (
            <Button
              isBlock
              isDisabled={edit.isPending}
              onPress={() => onFraming(true)}
              variant='ghost'
            >
              <FrameIcon aria-hidden='true' />
              {translate('photos.framing.open')}
            </Button>
          ) : null}
          {canEdit ? (
            <Button
              isBlock
              isPending={edit.isPending}
              onPress={() =>
                edit.save(photoRemovalOperations(person, photo), close)
              }
              variant='ghost'
            >
              <BinIcon aria-hidden='true' />
              {translate('photos.remove')}
            </Button>
          ) : null}
          <Button
            isBlock
            isDisabled={edit.isPending}
            onPress={close}
            variant='ghost'
          >
            {translate('photos.close')}
          </Button>
        </div>
      )}
    </FormDialog>
  )
}

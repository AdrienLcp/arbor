import type React from 'react'
import { ViewTransition } from 'react'

import type { EntityId } from '@arbor/protocol/entity-id'

import { PersonSearch } from '@/features/family-tree/person-search'
import { updateSettings } from '@/infrastructure/api/family-api'
import { useRefreshRouteData } from '@/infrastructure/router/navigation'
import { Button } from '@/presentation/components/button'
import { FailureNotice } from '@/presentation/components/failure-notice'
import { useTranslate } from '@/presentation/i18n/i18n-context'

import { useOpenFamily } from './family-loader'
import { startingChoices } from './starting-choices'
import { useApiAction } from './use-api-action'
import { usePersonFaces } from './use-person-faces'

import './settings-section.sass'

/** The couple the whole tree starts from, for the whole family: the keeper picks it, or lets Arbor choose. */
export const StartingCoupleSettings: React.FC = () => {
  const translate = useTranslate()
  const { family, familyId, key } = useOpenFamily()
  const refreshFamily = useRefreshRouteData()
  const { hasFailed, isPending, run } = useApiAction()
  const faces = usePersonFaces()

  const nameOf = (personIds: readonly EntityId[]): string | null => {
    const [first, second] = personIds.flatMap(
      (personId) => faces.get(personId)?.name ?? []
    )
    if (first === undefined) return null
    return second === undefined
      ? first
      : translate('familySettings.startingCouple.couple', { first, second })
  }
  const chosenName = nameOf(family.settings.startingPersonIds)

  const choices = startingChoices({
    personIds: [...faces.keys()],
    unions: family.family.unions
  })
  const searchable = choices.flatMap(({ id, personIds }) => {
    const face = faces.get(personIds[0])
    const name = nameOf(personIds)
    const years = personIds
      .flatMap((personId) => faces.get(personId)?.years || [])
      .join(' · ')
    return face === undefined || name === null
      ? []
      : { ...face, id, name, years }
  })

  const save = (startingPersonIds: readonly EntityId[]) =>
    run(
      () =>
        updateSettings({
          familyId,
          key,
          settings: { startingPersonIds: [...startingPersonIds] }
        }),
      () => void refreshFamily()
    )
  const pick = (choiceId: EntityId) => {
    const choice = choices.find(({ id }) => id === choiceId)
    if (choice !== undefined) save(choice.personIds)
  }

  return (
    <div className='settings-item'>
      <h3 className='settings-item-title'>
        {translate('familySettings.startingCouple.title')}
      </h3>
      <p className='settings-item-body'>
        {translate('familySettings.startingCouple.body')}
      </p>
      <div role='status'>
        <ViewTransition
          default='none'
          enter='fade-reveal'
          exit='fade-leave'
          key={chosenName}
        >
          <p className='settings-item-value'>
            {chosenName ?? translate('familySettings.startingCouple.automatic')}
          </p>
        </ViewTransition>
      </div>
      <PersonSearch
        label={translate('familySettings.startingCouple.field')}
        onPick={pick}
        people={searchable}
      />
      {hasFailed ? (
        <FailureNotice>{translate('common.failed')}</FailureNotice>
      ) : null}
      <div className='settings-item-actions'>
        <Button
          isDisabled={family.settings.startingPersonIds.length === 0}
          isPending={isPending}
          onPress={() => save([])}
          variant='ghost'
        >
          {translate('familySettings.startingCouple.clear')}
        </Button>
      </div>
    </div>
  )
}

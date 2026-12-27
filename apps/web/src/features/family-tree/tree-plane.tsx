import { classNames } from '@adrienlcp/react'
import type React from 'react'
import type { ButtonProps } from 'react-aria-components'

import type { EntityId } from '@arbor/protocol/entity-id'
import { INKS } from '@arbor/protocol/ink'
import type { Person } from '@arbor/protocol/person'

import { isLiving } from '@arbor/core/family/is-living'
import type { KinPath } from '@arbor/core/kinship/kinship'
import type { SnapGuides } from '@arbor/core/tree-layout/card-snap'
import type { TreeCard } from '@arbor/core/tree-layout/tree-layout'
import { CARD_WIDTH } from '@arbor/core/tree-layout/tree-metrics'

import { SnapGuideLines } from '@/features/arrange-tree/snap-guide-lines'
import { useFamilyInks } from '@/features/family-pages/use-family-inks'
import { kinHighlightOf } from '@/features/kinship/kin-highlight'
import { lifeYears } from '@/features/people/life-years'
import { personName } from '@/features/people/person-name'
import { PhotoPeek } from '@/features/photos/photo-peek'
import { PortraitImage } from '@/features/photos/portrait-image'
import { generationClass } from '@/presentation/components/generation-class'
import { GhostSlot } from '@/presentation/components/ghost-slot'
import { CameraIcon, CheckIcon } from '@/presentation/components/icons'
import { monogramOf } from '@/presentation/components/monogram'
import { SlotButton } from '@/presentation/components/slot-button'
import { Sticker } from '@/presentation/components/sticker'
import { useTranslate } from '@/presentation/i18n/i18n-context'

import { hiddenConnectors, isCardHidden } from './hidden-connectors'
import { isLargeTree } from './large-tree'
import { PersonTravel } from './person-travel'
import { RelationWords } from './relation-words'
import { pathOf, TreeLines } from './tree-lines'
import type { TreeScene } from './tree-scene'

import './tree-plane.sass'

const [FIRST_INK] = INKS

export type TreePlaneProps = {
  /** The card arrow keys and Tab land on: the only one in the tab order. */
  activeKey: string | null
  /** Whether the stickers carry the photos; else a camera marks who has one, shown beside their sticker under the pointer. */
  arePhotosShown: boolean
  focusId: EntityId
  /** The people chosen to move together, ticked; `null` when they are not being chosen. */
  chosenToMove: ReadonlySet<EntityId> | null
  /** Why the held card stops where it does; empty when nothing holds it. */
  guides: SnapGuides
  /** The people being moved, their cards lifted over the others. */
  heldIds: ReadonlySet<EntityId>
  /** The people hidden while choosing who to show: each card carries a tick, a press toggles it, the hidden fade in place. `null` outside that mode. */
  hiddenWhileChoosing: ReadonlySet<EntityId> | null
  /** Describes how to move between the stickers, on each of them. */
  instructionsId: string
  /** Whether cards glide to their new places, a change being taken back: a large tree's stickers do not travel on their own. */
  isGliding: boolean
  /** Whether people can be moved about. */
  isMovable: boolean
  /** Everyone sliding aside while someone is moved. */
  movedIds: ReadonlySet<EntityId>
  /** How two people are related, traced over the tree with everyone else faded; `null` when nothing is lit. */
  litPath: KinPath | null
  /** An arrow key pressed on a card; `true` when the key was an arrow, so its default scroll is kept from happening. */
  onArrowKey: (card: TreeCard, key: string) => boolean
  onFocusCard: (card: TreeCard) => void
  /** A card pressed, with Shift or Ctrl held to choose it along with others. */
  onPressPerson: (card: TreeCard, isAdding: boolean) => void
  /** The person whose sheet is open beside or under the tree, `null` when none is. */
  openPersonId: EntityId | null
  /** People whose sticker carries the amber tag: one of their dates looks wrong. */
  peopleToCheck: ReadonlySet<EntityId>
  persons: ReadonlyMap<EntityId, Person>
  /** Keeps a card's element, so the keyboard can move focus to it and the canvas centre on it. */
  registerCard: (key: string, element: HTMLElement | null) => void
  scene: TreeScene
  today: Temporal.PlainDate
}

/** The drawing at its natural size: generation bands when shown, relation lines, their words and the stickers, placed by the layout. */
export const TreePlane: React.FC<TreePlaneProps> = ({
  activeKey,
  arePhotosShown,
  focusId,
  chosenToMove,
  guides,
  heldIds,
  hiddenWhileChoosing,
  instructionsId,
  isGliding,
  isMovable,
  movedIds,
  litPath,
  onArrowKey,
  onFocusCard,
  onPressPerson,
  openPersonId,
  peopleToCheck,
  persons,
  registerCard,
  scene,
  today
}) => {
  const translate = useTranslate()
  /** The slot size the layout was computed for, handed to the stickers so the two never disagree. */
  const slotSize: React.CSSProperties = {
    '--slot-height': `${scene.layout.cardHeight}px`,
    '--slot-width': `${CARD_WIDTH}px`
  }
  const inks = useFamilyInks()
  const highlight =
    litPath === null ? null : kinHighlightOf(scene.layout, litPath)
  const isUnlit = (card: TreeCard): boolean =>
    highlight !== null && !highlight.cardKeys.has(card.key)
  const isChoosing = hiddenWhileChoosing !== null
  const isFaded = (card: TreeCard): boolean =>
    hiddenWhileChoosing !== null && isCardHidden(card, hiddenWhileChoosing)
  const hiddenLines =
    hiddenWhileChoosing === null
      ? new Set<never>()
      : hiddenConnectors(scene.layout, hiddenWhileChoosing)
  const placeOf = ({
    x,
    y
  }: {
    x: number
    y: number
  }): React.CSSProperties => ({
    '--x': `${x - scene.origin.x}px`,
    '--y': `${y - scene.origin.y}px`
  })

  const walkingProps = (
    card: TreeCard
  ): Pick<ButtonProps, 'excludeFromTabOrder' | 'onFocus' | 'onKeyDown'> &
    React.RefAttributes<HTMLButtonElement> => ({
    excludeFromTabOrder: card.key !== activeKey,
    onFocus: () => onFocusCard(card),
    onKeyDown: (event) => {
      if (onArrowKey(card, event.key)) {
        event.preventDefault()
      } else {
        event.continuePropagation()
      }
    },
    ref: (element) => registerCard(card.key, element)
  })

  const cardOf = (card: TreeCard) => {
    const isChosen = chosenToMove?.has(card.personId) === true
    const cardClassName = classNames(
      'tree-card',
      isChosen && 'is-chosen',
      isUnlit(card) && 'unlit',
      isFaded(card) && 'is-hidden',
      isMovable && !card.isRepeated && 'is-movable',
      heldIds.has(card.personId) && !card.isRepeated
        ? 'is-held'
        : (movedIds.has(card.personId) ||
            (isGliding && isLargeTree(persons))) &&
            'is-sliding'
    )

    const person = persons.get(card.personId)
    if (person === undefined) return null

    const isDeceased = !isLiving(person, today)
    const years = lifeYears(person, !isDeceased)
    const isUnnamed = personName(person) === null
    // Someone recorded with nothing known, like the parent two siblings share, reads as an empty slot: touching it opens their sheet to complete.
    const isUnknown =
      isUnnamed && years === '' && person.portraitPhotoId === null
    const sticker = (
      <SlotButton
        aria-describedby={instructionsId}
        aria-label={
          isUnknown
            ? translate('tree.unknownParent.title')
            : isUnnamed
              ? [translate('common.unnamedPerson'), years]
                  .filter((words) => words !== '')
                  .join(', ')
              : undefined
        }
        aria-pressed={
          isChoosing
            ? !isFaded(card)
            : chosenToMove === null
              ? undefined
              : isChosen
        }
        className={cardClassName}
        key={card.key}
        onPress={({ ctrlKey, metaKey, shiftKey }) =>
          onPressPerson(card, ctrlKey || metaKey || shiftKey)
        }
        style={placeOf(card)}
        {...walkingProps(card)}
      >
        {isUnknown ? (
          <GhostSlot
            action={translate('tree.unknownParent.action')}
            generation={card.generation}
            hint={translate('tree.unknownParent.hint')}
            style={slotSize}
            title={translate('tree.unknownParent.title')}
          />
        ) : (
          <Sticker
            checkTag={
              peopleToCheck.has(card.personId)
                ? translate('tree.checkTag')
                : undefined
            }
            className={classNames(
              card.personId === focusId && !card.isRepeated && 'focus',
              card.isRepeated && 'repeated'
            )}
            givenNames={person.givenNames}
            ink={inks.get(card.personId) ?? FIRST_INK}
            isDeceased={isDeceased}
            isOpen={card.personId === openPersonId && !card.isRepeated}
            lifeYears={years}
            monogram={monogramOf(person)}
            portrait={<PortraitImage photoId={person.portraitPhotoId} />}
            style={slotSize}
            surname={person.surname}
          />
        )}
        {person.portraitPhotoId === null || arePhotosShown ? null : (
          <span aria-hidden='true' className='tree-photo-mark'>
            <CameraIcon />
          </span>
        )}
        {/* Drawn as soon as people can be moved, unseen until they are chosen: the ticks fade in and out. */}
        {isChoosing || (isMovable && !card.isRepeated) ? (
          <span aria-hidden='true' className='tree-tick'>
            <CheckIcon className='tree-tick-mark' />
          </span>
        ) : null}
      </SlotButton>
    )

    const withPhoto =
      person.portraitPhotoId === null ? (
        sticker
      ) : (
        <PhotoPeek
          isDisabled={arePhotosShown}
          key={card.key}
          name={personName(person) ?? translate('common.unnamedPerson')}
          photoId={person.portraitPhotoId}
        >
          {sticker}
        </PhotoPeek>
      )

    return card.isRepeated ? (
      withPhoto
    ) : (
      <PersonTravel
        isStill={isLargeTree(persons)}
        key={card.key}
        personId={card.personId}
      >
        {withPhoto}
      </PersonTravel>
    )
  }

  return (
    <div
      className={classNames(
        'tree-plane',
        highlight !== null && 'is-lit',
        isChoosing && 'is-choosing',
        isMovable && 'is-movable',
        chosenToMove !== null && 'is-choosing-movers',
        !arePhotosShown && 'is-compact'
      )}
      style={{
        '--plane-height': `${scene.height}px`,
        '--plane-width': `${scene.width}px`
      }}
    >
      {(scene.hasGenerationBands ? scene.bands : []).map((band) => (
        <div
          className={classNames(
            'generation-strip',
            generationClass(band.generation)
          )}
          key={band.generation}
          style={{
            '--band-height': `${band.bottom - band.top}px`,
            '--y': `${band.top - scene.origin.y}px`
          }}
        />
      ))}
      <TreeLines hiddenLines={hiddenLines} scene={scene} />
      {highlight === null ? null : (
        <svg
          aria-hidden='true'
          className='kin-marker'
          height={scene.height}
          width={scene.width}
        >
          <g transform={`translate(${-scene.origin.x} ${-scene.origin.y})`}>
            {highlight.strokes.map((points) => (
              <path
                className='kin-marker-stroke'
                d={pathOf(points)}
                key={pathOf(points)}
              />
            ))}
          </g>
        </svg>
      )}
      {/* Under the stickers, so no guide ever crosses a name. */}
      {isMovable ? <SnapGuideLines guides={guides} scene={scene} /> : null}
      {scene.layout.cards.map(cardOf)}
      <RelationWords hiddenLines={hiddenLines} scene={scene} />
    </div>
  )
}

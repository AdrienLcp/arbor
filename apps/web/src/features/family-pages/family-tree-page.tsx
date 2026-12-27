import { classNames } from '@adrienlcp/react'
import type React from 'react'
import {
  startTransition,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
  useTransition,
  ViewTransition
} from 'react'

import type { EntityId } from '@arbor/protocol/entity-id'

import type { FamilyState } from '@arbor/core/family/family-state'
import { familyStateOfSnapshot } from '@arbor/core/family/family-state-of-snapshot'
import {
  familyWarnings,
  peopleToCheck
} from '@arbor/core/family/family-warnings'
import { withoutPeople } from '@arbor/core/family/without-people'
import { describeKinship } from '@arbor/core/kinship/describe-kinship'
import type { KinPath } from '@arbor/core/kinship/kinship'
import { linkBackOf } from '@arbor/core/relatives/hidden-people'
import { unplacedPeople } from '@arbor/core/relatives/unplaced-people'
import {
  arrangementOf,
  isArranged,
  layoutArrangement,
  placeAt
} from '@arbor/core/tree-layout/arrangement'
import {
  COMPACT_CARD_HEIGHT,
  compactLayout
} from '@arbor/core/tree-layout/compact-layout'
import { familyLineage } from '@arbor/core/tree-layout/family-lineage'
import type { TreePoint } from '@arbor/core/tree-layout/tree-layout'
import { CARD_HEIGHT } from '@arbor/core/tree-layout/tree-metrics'

import { ChoosingPanel } from '@/features/arrange-tree/choosing-panel'
import { MoveTool } from '@/features/arrange-tree/move-tool'
import { useArranging } from '@/features/arrange-tree/use-arranging'
import { useChosenPeople } from '@/features/arrange-tree/use-chosen-people'
import { DemoNotice } from '@/features/demo/demo-notice'
import { personIdOfMe } from '@/features/family-access/family-access'
import { AddPersonDialog } from '@/features/family-edits/add-person-dialog'
import { EditFailureNotice } from '@/features/family-edits/edit-failure-notice'
import type { AddingStart, Tie } from '@/features/family-edits/tie'
import { useFamilyEdit } from '@/features/family-edits/use-family-edit'
import type { PersonFace } from '@/features/family-tree/person-face'
import { PersonSearch } from '@/features/family-tree/person-search'
import {
  LiftedPersonContext,
  SheetFoldContext
} from '@/features/family-tree/person-travel'
import {
  DEFAULT_TOOLS_DOCK,
  INWARD_SIDES,
  MENU_PLACEMENTS,
  rememberToolsDock,
  type ToolsDock,
  toolsDockOnDevice
} from '@/features/family-tree/tools-dock'
import { TreeAddButton } from '@/features/family-tree/tree-add-button'
import { TreeCanvas } from '@/features/family-tree/tree-canvas'
import { TreeOutline } from '@/features/family-tree/tree-outline'
import { treeScene } from '@/features/family-tree/tree-scene'
import { SHORTCUT_KEYS } from '@/features/family-tree/tree-shortcut'
import { TreeSpread } from '@/features/family-tree/tree-spread'
import {
  firstFocusId,
  isInTree,
  layoutOfView,
  type TreeScope
} from '@/features/family-tree/tree-view'
import { UnplacedTray } from '@/features/family-tree/unplaced-tray'
import { useTreeShortcuts } from '@/features/family-tree/use-tree-shortcuts'
import { useTreeView } from '@/features/family-tree/use-tree-view'
import { familyKinship, kinPathOf } from '@/features/kinship/family-kinship'
import { SIDE_SHEET_WIDTH } from '@/features/person-sheet/side-sheet'
import { UndoTools } from '@/features/undo-last/undo-tools'
import { useUndoLast } from '@/features/undo-last/use-undo-last'
import { today } from '@/infrastructure/clock'
import {
  familyTreePathFor,
  type KinshipPair,
  personSheetPathFor,
  useChildPage,
  useGoBack,
  useLitKinshipPair,
  useNavigateTo,
  useOpenPersonSheet,
  useSheetPersonId
} from '@/infrastructure/router/navigation'
import {
  BOTTOM_SHEET_PEEK,
  BottomSheet
} from '@/presentation/components/bottom-sheet'
import { Button } from '@/presentation/components/button'
import { AddIcon, ChooseIcon } from '@/presentation/components/icons'
import { Main } from '@/presentation/components/main'
import {
  FOLDED_BAR_SCREEN,
  PHONE_SCREEN
} from '@/presentation/components/phone-screen'
import { useMediaQuery } from '@/presentation/components/use-media-query'
import { WithTooltip } from '@/presentation/components/with-tooltip'
import { DocumentTitle } from '@/presentation/head/document-title'
import { useLocale, useTranslate } from '@/presentation/i18n/i18n-context'
import {
  applyPhotosShown,
  arePhotosShown as arePhotosShownOnDevice,
  rememberPhotosShown
} from '@/presentation/theme/shown-photos'

import { ChooseBar } from './choose-bar'
import { FamilyAppBar } from './family-app-bar'
import { useOpenFamily } from './family-loader'
import { HiddenNote } from './hidden-note'
import { useHiddenPeople } from './hidden-people-provider'
import { PhotosMenuSection, PhotosSwitch } from './photos-switch'
import {
  type TreeArrangement,
  TreeViewMenu,
  TreeViewSections
} from './tree-view-menu'
import { useHiddenPeopleWords } from './use-hidden-people-words'
import { usePersonFaces } from './use-person-faces'
import { useWhoAmI } from './who-am-i-provider'

import './family-tree-page.sass'

/** Time to read what came of taking a change back. Not a motion token: those drop to nothing under reduced motion, and the words with them. */
const SAID_FOR_MS = 4400

type FamilyTreeProps = {
  /** Where the tree turns when the person in its middle is put in the bin. */
  fallbackFocusId: EntityId | null
  /** The family as drawn: without the people this device hides, unless a kinship path or the choice of who to show needs everyone. */
  family: FamilyState
  initialFocusId: EntityId
  /** How two people are related, traced over the whole tree. */
  litKinship: LitKinship | null
  myPersonId: EntityId | null
}

type LitKinship = { path: KinPath; relativeId: EntityId; sentence: string }

/** What the screen draws of the chosen scope: a lit path needs the whole family, a phone's canvas always draws everyone (touching a person only centres them), and each screen reads generations its own way (a computer's bands, a phone's page by page). */
const scopeOnScreen = ({
  isLit,
  isPhone,
  scope
}: {
  isLit: boolean
  isPhone: boolean
  scope: TreeScope
}): TreeScope => {
  if (isLit) return 'whole'
  if (isPhone) {
    if (scope === 'around') return 'whole'
    return scope === 'generations' ? 'spread' : scope
  }
  return scope === 'spread' ? 'generations' : scope
}

/** The kinship the address asks the tree to light up, `null` when it names someone out of the tree or no path joins them. */
const useLitKinship = (
  family: FamilyState,
  faces: ReadonlyMap<EntityId, PersonFace>,
  myPersonId: EntityId | null
): LitKinship | null => {
  const locale = useLocale()
  const pair: KinshipPair | null = useLitKinshipPair()
  if (
    pair === null ||
    !isInTree(family, pair.personId) ||
    !isInTree(family, pair.relativeId)
  ) {
    return null
  }
  const kinship = familyKinship(family, pair)
  const path = kinPathOf(kinship)
  if (path === null) return null
  const calledName = (personId: EntityId): string => {
    const face = faces.get(personId)
    return face === undefined ? '' : face.givenNames || face.name
  }
  return {
    path,
    relativeId: pair.relativeId,
    sentence: describeKinship(kinship, {
      locale,
      person:
        pair.personId === myPersonId
          ? 'you'
          : { name: calledName(pair.personId) },
      relative:
        pair.relativeId === myPersonId
          ? 'you'
          : { name: calledName(pair.relativeId) }
    })
  }
}

const FamilyTree: React.FC<FamilyTreeProps> = ({
  fallbackFocusId,
  family,
  initialFocusId,
  litKinship,
  myPersonId
}) => {
  const translate = useTranslate()
  const navigateTo = useNavigateTo()
  const { family: response, familyId } = useOpenFamily()
  const { startingPersonIds } = response.settings
  const day = today()
  const isPhone = useMediaQuery(PHONE_SCREEN)
  const isFolded = useMediaQuery(FOLDED_BAR_SCREEN)
  /** A large family takes a moment to draw: the page says so while it does. */
  const [isChanging, startChange] = useTransition()
  const [arePhotosShown, setPhotosShown] = useState(arePhotosShownOnDevice)
  // With the commit rather than the press, so the stickers change along with the drawing and slide to their new places.
  useLayoutEffect(() => applyPhotosShown(arePhotosShown), [arePhotosShown])
  const showPhotos = (areShown: boolean) => {
    rememberPhotosShown(areShown)
    startChange(() => setPhotosShown(areShown))
  }
  const [pickedDock, setPickedDock] = useState(toolsDockOnDevice)
  const toolsDock = isPhone ? DEFAULT_TOOLS_DOCK : pickedDock
  const dockTools = (dock: ToolsDock) => {
    rememberToolsDock(dock)
    setPickedDock(dock)
  }
  const inwardSide = INWARD_SIDES[toolsDock.edge]
  const sheet = useChildPage()
  const sheetPersonId = useSheetPersonId()
  const closeSheet = useGoBack(familyTreePathFor(familyId))
  // Going back is a popstate, which React renders at once with no view transition and which cuts a running one short: the sheet folds away in a transition of its own first, and the address follows once it has.
  const [foldingId, setFoldingId] = useState<EntityId | null>(null)
  // The fold holds only the sheet it was started on, and until the address has left it: let go any sooner, the sheet would open again for a moment.
  const isFolding = foldingId !== null && foldingId === sheetPersonId
  if (foldingId !== null && !isFolding) setFoldingId(null)
  const goBackOnceFolded = useEffectEvent((personId: EntityId) => {
    const foldedPath = personSheetPathFor({ familyId, personId })
    // Whatever was pressed while the sheet folded has moved the address on, and going back would undo it.
    const goBackIfStill = () => {
      if (window.location.pathname === foldedPath) closeSheet()
    }
    const fold = document.activeViewTransition
    // A browser without `activeViewTransition` leaves it undefined.
    if (fold) void fold.finished.finally(goBackIfStill)
    else goBackIfStill()
  })
  useEffect(() => {
    if (foldingId !== null) goBackOnceFolded(foldingId)
  }, [foldingId])
  const openPersonId = isFolding ? null : sheetPersonId
  const openSheet = isFolding ? null : sheet
  // Both held steady, a function from `useState` and an id, or every sticker the tree draws would draw again on every change of the page.
  const foldSheet = setFoldingId
  const liftedPersonId = isPhone ? null : openPersonId
  const { setFocus, setScope, showAround, view } = useTreeView({
    fallbackFocusId,
    initialFocusId,
    isInTree: (personId) => isInTree(family, personId),
    myPersonId,
    // A computer's side sheet lies over the tree, which stays still beneath it; a phone's bottom sheet would hide the person touched, so the tree turns to them.
    shownPersonId: isPhone ? openPersonId : null,
    startChange,
    turnsToMe: openPersonId === null
  })
  const faces = usePersonFaces()
  const choice = useHiddenPeople()
  const hiddenWords = useHiddenPeopleWords(faces)
  const edit = useFamilyEdit()
  const [adding, setAdding] = useState<AddingStart | null>(null)
  /** Opens "Add someone" next to a person, the one in the middle of the tree by default. */
  const startAdding = (tie: Tie | null, personId: EntityId | null) =>
    setAdding({ anchorId: personId ?? view.focusId, tie })
  /** Who the search last found, a new object at each search so the same person can be found again; let go once the view changes. */
  const [sought, setSought] = useState<{ personId: EntityId } | null>(null)
  const isSpread = isPhone && view.scope === 'spread'
  const lit = isSpread ? null : litKinship
  const isChoosing = choice.isChoosing && lit === null
  const focusId = lit?.relativeId ?? view.focusId
  const focusSheetPath = personSheetPathFor({ familyId, personId: focusId })
  /** Touching anyone on the canvas opens their sheet, every change at hand; the tree turns to them behind it. */
  const goToSheetOf = useOpenPersonSheet(familyId)
  const openSheetOf = (personId: EntityId) =>
    startChange(() => goToSheetOf(personId))
  /** On a spread, touching the person in the middle opens their sheet; anyone else's page turns to them. */
  const turnSpreadTo = (personId: EntityId) => {
    if (personId === view.focusId) {
      openSheetOf(personId)
      return
    }
    setFocus(personId)
  }
  const focusName =
    faces.get(view.focusId)?.name ?? translate('common.unnamedPerson')
  const shownScope = scopeOnScreen({
    isLit: lit !== null,
    isPhone,
    scope: view.scope
  })
  // Until the visitor picks one, the tree opens as the family left it: free once someone was moved.
  const [pickedArrangement, setPickedArrangement] =
    useState<TreeArrangement | null>(null)
  const isFree =
    shownScope === 'whole' &&
    (pickedArrangement ?? (isArranged(family) ? 'free' : 'tidy')) === 'free'
  const arrangement = isFree ? arrangementOf(family, startingPersonIds) : null
  const arranging = useArranging({
    arrangement,
    onTidied: () => setPickedArrangement(null),
    persons: family.persons
  })
  const undoLast = useUndoLast()
  const movers = useChosenPeople()
  /** How many times balancing found nothing left to even out: said anew each time. */
  const [balancedAt, setBalancedAt] = useState(0)
  const balance = () => {
    undoLast.forgetOutcome()
    setBalancedAt(arranging.balance() ? 0 : balancedAt + 1)
  }
  const canMove = isFree && edit.canEdit && lit === null && !isChoosing
  if (!canMove && movers.isChoosing) movers.stop()
  const placesOfPoints = (points: ReadonlyMap<EntityId, TreePoint>) =>
    new Map(
      [...points].map(([personId, point]) => [
        personId,
        placeAt(point, arePhotosShown ? CARD_HEIGHT : COMPACT_CARD_HEIGHT)
      ])
    )
  /** Adding waits while a kinship is lit, and while choosing who to show. */
  const canAdd = edit.canEdit && lit === null && !isChoosing
  const searchInput = useRef<HTMLInputElement>(null)
  const closeWhatIsOpen = () => {
    if (movers.isChoosing) {
      movers.stop()
      return
    }
    if (!isPhone && openPersonId !== null)
      startTransition(() => foldSheet(openPersonId))
  }
  useTreeShortcuts({
    add: canAdd ? () => startAdding(null, focusId) : undefined,
    close: closeWhatIsOpen,
    redo: edit.canEdit ? undoLast.redo : undefined,
    search: isChoosing ? undefined : () => searchInput.current?.focus(),
    undo: edit.canEdit ? undoLast.undo : undefined
  })

  const aroundTitle = translate('tree.titleAround', { name: focusName })
  const title =
    lit?.sentence ??
    {
      around: aroundTitle,
      generations: translate('tree.titleWhole'),
      list: translate('tree.outline.label'),
      spread: aroundTitle,
      whole: translate('tree.titleWhole')
    }[shownScope]
  const sheetName =
    (sheetPersonId === null ? undefined : faces.get(sheetPersonId)?.name) ??
    translate('common.unnamedPerson')
  const scopeOptions = isPhone
    ? [
        { label: translate('tree.scope.tree'), value: 'whole' as const },
        { label: translate('tree.scope.page'), value: 'spread' as const },
        { label: translate('tree.scope.list'), value: 'list' as const }
      ]
    : [
        { label: translate('tree.scope.around'), value: 'around' as const },
        { label: translate('tree.scope.whole'), value: 'whole' as const },
        {
          label: translate('tree.scope.generations'),
          value: 'generations' as const
        },
        { label: translate('tree.scope.list'), value: 'list' as const }
      ]

  /** A phone's page of the spread has no ticks: choosing starts on the list. */
  const startChoosing = () => {
    if (shownScope === 'spread') setScope('list')
    choice.startChoosing()
  }
  /** Picking someone in the search opens their sheet, the tree closing in on them with everyone still around. Someone hidden shows again, with their link to the tree. */
  const pickPerson = (personId: EntityId) => {
    if (choice.hidden.hiddenIds.has(personId)) choice.toggle(personId)
    if (shownScope === 'list') setScope('whole')
    setFocus(personId)
    startChange(() => setSought({ personId }))
    openSheetOf(personId)
  }
  const carriedLineOf = (personId: EntityId): string | null =>
    choice.hidden.carriedIds.has(personId)
      ? translate('tree.choose.carriedBy', {
          names: hiddenWords.namesOf(
            linkBackOf(familyLineage(family), choice.hidden, personId)
          )
        })
      : null
  /** A phone's one row of tools has no room for both this and moving people: it stays in the menu then. */
  const chooseTool =
    isFolded && !canMove && lit === null && !isChoosing ? (
      <WithTooltip label={translate('tree.choose.action')}>
        <Button
          aria-label={translate('tree.choose.action')}
          onPress={startChoosing}
          variant='quiet'
        >
          <ChooseIcon aria-hidden='true' />
        </Button>
      </WithTooltip>
    ) : null

  const shownArrangement: TreeArrangement | null =
    shownScope === 'whole' ? (isFree ? 'free' : 'tidy') : null
  const viewMenu = {
    arrangement: shownArrangement,
    onArrangementChange: (picked: TreeArrangement) => {
      setSought(null)
      startChange(() => setPickedArrangement(picked))
      setScope('whole')
    },
    onChoose: startChoosing,
    onViewChange: (scope: TreeScope) => {
      setSought(null)
      setScope(scope)
    },
    view: shownScope,
    viewOptions: scopeOptions
  }
  /** A lit kinship path is drawn on the whole family, and offers only to clear it; choosing who to show ends before the view changes. */
  const canChangeView = lit === null && !isChoosing

  const drawing = () => {
    if (shownScope === 'list') {
      return (
        <TreeOutline
          choosing={
            isChoosing
              ? {
                  carriedLineOf,
                  hiddenIds: choice.hidden.hiddenIds,
                  onToggle: choice.toggle
                }
              : null
          }
          faces={faces}
          lineage={familyLineage(family)}
          onPressPerson={showAround}
        />
      )
    }
    if (shownScope === 'spread') {
      return (
        <TreeSpread
          faces={faces}
          focusId={view.focusId}
          // A new page opens at its top, its parents in sight.
          key={view.focusId}
          lineage={familyLineage(family)}
          onAdd={
            edit.canEdit ? (relation) => startAdding(relation, null) : undefined
          }
          onPressPerson={turnSpreadTo}
          sheetPath={focusSheetPath}
        />
      )
    }
    const layout =
      arrangement === null
        ? layoutOfView(
            family,
            { ...view, focusId, scope: shownScope },
            startingPersonIds
          )
        : layoutArrangement(arrangement, {
            isCompact: !arePhotosShown,
            moved: arranging.moved
          })
    const scene = treeScene({
      hasGenerationBands: shownScope === 'generations',
      layout:
        arePhotosShown || arrangement !== null ? layout : compactLayout(layout),
      persons: family.persons
    })
    return (
      <TreeCanvas
        addTool={
          <>
            {canAdd && isPhone ? (
              <TreeAddButton onPress={() => startAdding(null, focusId)} />
            ) : null}
            {chooseTool}
            {canMove ? (
              <MoveTool
                isArranged={isArranged(family)}
                isPending={arranging.isPending}
                onBalance={balance}
                onChooseSeveral={movers.start}
                onTidy={arranging.tidy}
                placement={isFolded ? 'top' : MENU_PLACEMENTS[toolsDock.edge]}
                tooltipPlacement={inwardSide}
              />
            ) : null}
            {canAdd && !isPhone ? (
              <UndoTools
                canRedo={undoLast.canRedo}
                canUndo={undoLast.canUndo}
                onRedo={undoLast.redo}
                onUndo={undoLast.undo}
                tooltipPlacement={inwardSide}
              />
            ) : null}
          </>
        }
        arePhotosShown={arePhotosShown}
        coveredBottomShare={
          openSheet !== null && isPhone ? BOTTOM_SHEET_PEEK : 0
        }
        focusId={focusId}
        hiddenWhileChoosing={isChoosing ? choice.hidden.hiddenIds : null}
        isArranged={isFree}
        isGliding={undoLast.isGliding}
        label={title}
        litPath={lit?.path ?? null}
        moves={
          canMove && arrangement !== null
            ? {
                chosenIds: movers.chosenIds,
                isChoosing: movers.isChoosing,
                lineage: arrangement.lineage,
                movedIds: arranging.slidingIds,
                onChoose: movers.choose,
                onDrop: (points) => arranging.drop(placesOfPoints(points)),
                onHold: (points) => arranging.hold(placesOfPoints(points)),
                onToggle: movers.toggle
              }
            : null
        }
        onDockTools={isPhone ? null : dockTools}
        onPressPerson={isChoosing ? choice.toggle : openSheetOf}
        openPersonId={openPersonId}
        peopleToCheck={peopleToCheck(familyWarnings(family))}
        persons={family.persons}
        scene={scene}
        sideSheetWidth={isPhone ? 0 : SIDE_SHEET_WIDTH}
        sought={sought}
        today={day}
        toolsDock={toolsDock}
        // A phone's canvas opens on the focus person at the stickers' own size: the whole tree fitted on its screen would be too small to read.
        wholeTreeView={
          !isPhone && (shownScope === 'whole' || shownScope === 'generations')
            ? isFree
              ? 'free'
              : shownScope
            : null
        }
      />
    )
  }

  return (
    <>
      <FamilyAppBar
        phoneMenuSections={
          <>
            {canChangeView ? <TreeViewSections {...viewMenu} /> : null}
            <PhotosMenuSection isOn={arePhotosShown} onChange={showPhotos} />
          </>
        }
        primaryAction={
          canAdd && !isPhone ? (
            <WithTooltip
              label={translate('add.title')}
              placement='bottom'
              shortcut={SHORTCUT_KEYS.add}
            >
              <Button
                className='family-bar-add'
                onPress={() => startAdding(null, focusId)}
              >
                <AddIcon aria-hidden='true' />
                {translate('link.open')}
              </Button>
            </WithTooltip>
          ) : null
        }
        search={
          isChoosing ? null : (
            <WithTooltip
              isField
              label={translate('tree.search.label')}
              placement='bottom'
              shortcut={SHORTCUT_KEYS.search}
            >
              <PersonSearch
                inputRef={searchInput}
                onPick={pickPerson}
                people={[...faces.values()]}
              />
            </WithTooltip>
          )
        }
        tools={
          <>
            {canChangeView ? <TreeViewMenu {...viewMenu} /> : null}
            <PhotosSwitch isOn={arePhotosShown} onChange={showPhotos} />
          </>
        }
      />
      <SheetFoldContext value={foldSheet}>
        <LiftedPersonContext value={liftedPersonId}>
          <Main className='family-tree-page'>
            {sheet === null ? (
              <DocumentTitle>{`${title} — ${response.settings.name}`}</DocumentTitle>
            ) : null}
            <div className='family-tree-head'>
              <h1
                className={classNames(
                  'family-tree-title',
                  lit !== null && 'is-sentence'
                )}
              >
                {title}
              </h1>
              {lit === null ? null : (
                <Button
                  onPress={() => navigateTo(familyTreePathFor(familyId))}
                  variant='ghost'
                >
                  {translate('kinship.clear')}
                </Button>
              )}
              <div className='family-tree-notes'>
                <DemoNotice familyId={familyId} />
                {canMove && arranging.failure !== null ? (
                  <EditFailureNotice failure={arranging.failure} />
                ) : null}
                {isChoosing || lit !== null ? null : (
                  <HiddenNote
                    count={choice.hidden.hiddenIds.size}
                    onChoose={startChoosing}
                  />
                )}
              </div>
              {isChoosing ? (
                <ChooseBar
                  help={translate(
                    shownScope === 'list'
                      ? 'tree.choose.helpList'
                      : 'tree.choose.help'
                  )}
                  hiddenCount={choice.hidden.hiddenIds.size}
                  onDone={choice.stopChoosing}
                  onOpenList={
                    isPhone && shownScope !== 'list'
                      ? () => setScope('list')
                      : undefined
                  }
                  onShowEveryone={choice.showEveryone}
                  sentence={hiddenWords.sentenceOf(choice.lastChange)}
                />
              ) : (
                <UnplacedTray
                  faces={faces}
                  onPressPerson={openSheetOf}
                  personIds={unplacedPeople(family)}
                />
              )}
            </div>
            <div
              className='family-tree-stage'
              data-tools-edge={isPhone ? undefined : toolsDock.edge}
              style={{ '--side-sheet-width': `${SIDE_SHEET_WIDTH}px` }}
            >
              <div className='family-tree-drawing'>{drawing()}</div>
              <ChoosingPanel
                chosenCount={movers.isChoosing ? movers.chosenIds.size : null}
                onDone={movers.stop}
              />
              <div className='family-tree-wait' role='status'>
                {isChanging ? (
                  <p className='family-tree-wait-words'>
                    {translate('tree.wait')}
                  </p>
                ) : undoLast.outcome === null ? (
                  balancedAt === 0 ? null : (
                    <p
                      className='family-tree-said'
                      key={`balanced-${balancedAt}`}
                      onAnimationEnd={() => setBalancedAt(0)}
                      style={{ '--said-for': `${SAID_FOR_MS}ms` }}
                    >
                      {translate('tree.arrange.balanced')}
                    </p>
                  )
                ) : (
                  <p
                    className='family-tree-said'
                    key={undoLast.outcome.at}
                    onAnimationEnd={undoLast.forgetOutcome}
                    style={{ '--said-for': `${SAID_FOR_MS}ms` }}
                  >
                    {translate(`tree.undoLast.${undoLast.outcome.said}`)}
                  </p>
                )}
              </div>
              {isPhone || openSheet === null ? null : (
                // The sheet slides in and out as a view transition rather than a keyframe, so the sticker lifted from the tree lands where the sheet stands once in.
                <ViewTransition
                  default='none'
                  enter='side-sheet-in'
                  exit='side-sheet-out'
                >
                  {sheet}
                </ViewTransition>
              )}
            </div>
            {/* A fold takes the sheet off the page in its own commit: react-aria closing it would answer in a commit of its own, which cuts the fold short. */}
            {isPhone && !isFolding ? (
              <BottomSheet
                isOpen={sheet !== null}
                label={translate('sheet.title', { name: sheetName })}
                onClose={() => {
                  const personId = sheetPersonId
                  if (personId !== null)
                    startTransition(() =>
                      foldSheet((folding) => folding ?? personId)
                    )
                }}
              >
                {sheet}
              </BottomSheet>
            ) : null}
            <AddPersonDialog onClose={() => setAdding(null)} start={adding} />
          </Main>
        </LiftedPersonContext>
      </SheetFoldContext>
    </>
  )
}

/** The family drawn as a tree: around the visitor when they are in it, else the whole family from its founders. */
export const FamilyTreePage: React.FC = () => {
  const translate = useTranslate()
  const { family: response } = useOpenFamily()
  const { me } = useWhoAmI()
  const { hidden, isChoosing } = useHiddenPeople()
  const myPersonId = personIdOfMe(me)
  const everyone = familyStateOfSnapshot(response.family)
  const sheetPersonId = useSheetPersonId()
  const faces = usePersonFaces()
  const litKinship = useLitKinship(everyone, faces, myPersonId)
  // A lit kinship path is traced over everyone; choosing who to show draws everyone too, the hidden faded in place.
  const isEveryoneDrawn = litKinship !== null || isChoosing
  const family = isEveryoneDrawn
    ? everyone
    : withoutPeople(everyone, hidden.hiddenIds)
  const arrivalFocusId = firstFocusId({
    family,
    me: myPersonId,
    startingPersonIds: response.settings.startingPersonIds
  })
  const focusId =
    sheetPersonId !== null && isInTree(family, sheetPersonId)
      ? sheetPersonId
      : arrivalFocusId

  return (
    <div className='family-tree-screen'>
      {focusId === null ? (
        <>
          <FamilyAppBar />
          <Main className='family-tree-empty'>
            <DocumentTitle>{`${translate('tree.titleWhole')} — ${response.settings.name}`}</DocumentTitle>
            <p>{translate('tree.empty')}</p>
          </Main>
        </>
      ) : (
        <FamilyTree
          fallbackFocusId={arrivalFocusId}
          family={family}
          initialFocusId={focusId}
          litKinship={litKinship}
          myPersonId={myPersonId}
        />
      )}
    </div>
  )
}

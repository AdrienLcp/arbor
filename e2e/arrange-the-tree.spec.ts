import { expect, type Page, test } from '@playwright/test'

import {
  addRelative,
  createFamilyFromHome,
  openHydrated,
  openSheetFromTree
} from './support/journeys'
import { familyAppBar, historyPage, treePage } from './support/locators'

const COMPUTER = { height: 900, width: 1440 }
const PHONE = { height: 844, width: 390 }
const KEEPER_NAME = 'Jeanne Delorme'
const PARTNER_NAME = 'Louis Martin'
const CHILD_NAME = 'Rose Delorme'
/** Longer than a press rests on a card before it comes along. */
const HOLD_MS = 500
const FINGER_STEPS = 10
const FRAME_MS = 16
const SETTLE_CHECK_MS = 150
const TWO_SCREENS_TIMEOUT_MS = 120_000

const boxOf = async (page: Page, name: string) => {
  const box = await treePage(page).person(name).boundingBox()
  if (box === null) throw new Error(`${name} is not on the tree`)
  return box
}

const toTenth = (value: number) => Math.round(value * 10) / 10

/** To a tenth of a pixel: a browser's own arithmetic drifts below that. */
const middleOf = async (page: Page, name: string) => {
  const { height, width, x, y } = await boxOf(page, name)
  return { x: toTenth(x + width / 2), y: toTenth(y + height / 2) }
}

/** Where someone stands from someone else, in stickers: the same whatever the zoom. */
const offsetOf = async (page: Page, name: string, from: string) => {
  const box = await boxOf(page, name)
  const origin = await boxOf(page, from)
  return {
    x: toTenth((box.x - origin.x) / box.width),
    y: toTenth((box.y - origin.y) / box.width)
  }
}

const chooseLayout = async (page: Page, name: string) => {
  await treePage(page).viewMenu.click()
  await treePage(page).view(name).click()
}

/**
 * The father arranges the tree with the mouse; a relative opens the same
 * arrangement on a phone, pans without moving anyone, moves someone by
 * holding them, and the history takes a move back.
 */
test('[e2e] people moved by hand stay where they were put, for the whole family, and a move is undone from the history', async ({
  browser
}) => {
  test.setTimeout(TWO_SCREENS_TIMEOUT_MS)
  const computer = await (
    await browser.newContext({ viewport: COMPUTER })
  ).newPage()
  const phone = await (
    await browser.newContext({
      hasTouch: true,
      isMobile: true,
      viewport: PHONE
    })
  ).newPage()
  const keeper = await (await browser.newContext({ viewport: PHONE })).newPage()

  const link = await createFamilyFromHome(keeper, {
    givenNames: 'Jeanne',
    surname: 'Delorme'
  })
  await openSheetFromTree(keeper, KEEPER_NAME)
  await addRelative(keeper, 'Add a partner', {
    givenNames: 'Louis',
    surname: 'Martin'
  })
  await addRelative(keeper, 'Add a child', { givenNames: 'Rose' })

  await openHydrated(computer, link)
  await chooseLayout(computer, 'Free')
  const beforeQuickDrag = await middleOf(computer, CHILD_NAME)
  const offsetBefore = await offsetOf(computer, CHILD_NAME, KEEPER_NAME)
  await computer.mouse.move(beforeQuickDrag.x, beforeQuickDrag.y)
  await computer.mouse.down()
  await computer.mouse.move(beforeQuickDrag.x + 60, beforeQuickDrag.y, {
    steps: 6
  })
  await computer.mouse.up()
  await expect
    .poll(
      async () => (await middleOf(computer, CHILD_NAME)).x,
      'a quick drag from someone pans the tree'
    )
    .toBeGreaterThan(beforeQuickDrag.x + 30)
  await expect
    .poll(async () => {
      const { x } = await middleOf(computer, CHILD_NAME)
      await computer.waitForTimeout(SETTLE_CHECK_MS)
      return x === (await middleOf(computer, CHILD_NAME)).x
    })
    .toBe(true)
  expect(
    await offsetOf(computer, CHILD_NAME, KEEPER_NAME),
    'and moves nobody'
  ).toEqual(offsetBefore)
  const parent = await middleOf(computer, KEEPER_NAME)
  const child = await middleOf(computer, CHILD_NAME)
  const saved = computer.waitForResponse(
    (response) => response.request().method() === 'POST' && response.ok()
  )
  await computer.mouse.move(child.x, child.y)
  await computer.mouse.down()
  await computer.waitForTimeout(HOLD_MS)
  await computer.mouse.move(child.x + 310, child.y + 40, { steps: 12 })
  await computer.mouse.up()
  await saved
  const dropped = await middleOf(computer, CHILD_NAME)
  expect(dropped.x, 'the card follows the pointer').toBeCloseTo(
    child.x + 310,
    0
  )
  expect(await middleOf(computer, KEEPER_NAME), 'nobody else moves').toEqual(
    parent
  )
  await expect(
    computer.locator('.person-sheet'),
    'letting go opens no sheet'
  ).toHaveCount(0)
  const arranged = await offsetOf(computer, CHILD_NAME, KEEPER_NAME)

  await computer.keyboard.press('Control+z')
  await expect
    .poll(
      () => offsetOf(computer, CHILD_NAME, KEEPER_NAME),
      'Ctrl+Z takes the move back'
    )
    .toEqual(offsetBefore)
  await expect(computer.getByText('Undone.')).toBeVisible()
  await computer.getByRole('button', { name: 'Redo (Ctrl+Y)' }).click()
  await expect
    .poll(
      () => offsetOf(computer, CHILD_NAME, KEEPER_NAME),
      'and the button brings it again'
    )
    .toEqual(arranged)

  await openHydrated(phone, link)
  await expect
    .poll(
      () => offsetOf(phone, CHILD_NAME, KEEPER_NAME),
      'a relative opens the same arrangement'
    )
    .toEqual(arranged)

  const touch = await phone.context().newCDPSession(phone)
  const drag = async (name: string, dx: number, holdMs: number) => {
    const { x, y } = await middleOf(phone, name)
    const at = (step: number) => [
      { id: 1, x: x + (dx * step) / FINGER_STEPS, y }
    ]
    await touch.send('Input.dispatchTouchEvent', {
      touchPoints: at(0),
      type: 'touchStart'
    })
    await phone.waitForTimeout(holdMs)
    for (let step = 1; step <= FINGER_STEPS; step += 1) {
      await touch.send('Input.dispatchTouchEvent', {
        touchPoints: at(step),
        type: 'touchMove'
      })
      await phone.waitForTimeout(FRAME_MS)
    }
    await touch.send('Input.dispatchTouchEvent', {
      touchPoints: [],
      type: 'touchEnd'
    })
  }
  const partnerOffset = await offsetOf(phone, PARTNER_NAME, KEEPER_NAME)
  const beforePan = await middleOf(phone, PARTNER_NAME)
  await drag(PARTNER_NAME, -60, 0)
  expect(
    (await middleOf(phone, PARTNER_NAME)).x,
    'a finger that does not rest pans the tree'
  ).toBeLessThan(beforePan.x - 20)
  await expect(
    phone.locator('.bottom-sheet'),
    'panning from a person opens no sheet'
  ).toHaveCount(0)

  await expect
    .poll(async () => {
      const { x } = await middleOf(phone, KEEPER_NAME)
      await phone.waitForTimeout(SETTLE_CHECK_MS)
      return x === (await middleOf(phone, KEEPER_NAME)).x
    }, 'the panned tree glides to a stop')
    .toBe(true)
  expect(await offsetOf(phone, CHILD_NAME, KEEPER_NAME)).toEqual(arranged)
  const beforeHold = await middleOf(phone, KEEPER_NAME)
  await drag(PARTNER_NAME, -60, HOLD_MS)
  expect(
    await middleOf(phone, KEEPER_NAME),
    'a finger that rests moves the person, not the tree'
  ).toEqual(beforeHold)
  await expect
    .poll(async () => (await offsetOf(phone, PARTNER_NAME, KEEPER_NAME)).x)
    .toBeLessThan(partnerOffset.x)

  await openHydrated(computer, link)
  await treePage(computer).person(CHILD_NAME).focus()
  const beforeKeys = await offsetOf(computer, CHILD_NAME, KEEPER_NAME)
  await computer.keyboard.down('Shift')
  for (let press = 0; press < 7; press += 1)
    await computer.keyboard.press('ArrowDown')
  await computer.keyboard.up('Shift')
  await expect
    .poll(async () => (await offsetOf(computer, CHILD_NAME, KEEPER_NAME)).y)
    .toBeGreaterThan(beforeKeys.y)

  await treePage(computer).move.click()
  await treePage(computer).moveItem('Tidy everything').click()
  await computer
    .getByRole('alertdialog')
    .getByRole('button', { name: 'Tidy for everyone' })
    .click()
  await expect(
    treePage(computer).move,
    'tidied for everyone, the tree shows its rows again'
  ).toHaveCount(0)

  await familyAppBar(computer).menu.click()
  await computer.getByRole('menuitem', { name: 'What changed' }).click()
  await expect(computer.getByText('tidied the tree')).toBeVisible()
  await expect(
    computer.getByText('moved Rose Delorme in the tree')
  ).toBeVisible()
  await expect(
    computer.getByText('changed the layout of the tree')
  ).toBeVisible()

  await historyPage(computer)
    .line('tidied the tree')
    .getByRole('button', { name: /^Undo the change/ })
    .first()
    .click()
  await computer.getByRole('button', { name: 'Yes, undo' }).click()
  await expect(
    historyPage(computer).undoneBy('someone in the family')
  ).toBeVisible()
  await openHydrated(computer, link)
  await treePage(computer).move.click()
  await expect(
    treePage(computer).moveItem('Tidy everything'),
    'the undo brings the arrangement back'
  ).toBeEnabled()
  await computer.keyboard.press('Escape')

  const covered = await middleOf(computer, PARTNER_NAME)
  const held = await middleOf(computer, CHILD_NAME)
  const stepAside = computer.waitForResponse(
    (response) => response.request().method() === 'POST' && response.ok()
  )
  await computer.mouse.move(held.x, held.y)
  await computer.mouse.down()
  await computer.waitForTimeout(HOLD_MS)
  await computer.mouse.move(covered.x - 20, covered.y, { steps: 12 })
  await computer.mouse.up()
  await stepAside
  await expect(async () => {
    const child = await boxOf(computer, CHILD_NAME)
    const partner = await boxOf(computer, PARTNER_NAME)
    expect(
      Math.abs(partner.x - child.x),
      'whoever is covered steps aside'
    ).toBeGreaterThan(child.width)
  }).toPass()
})

test('[e2e] several people chosen together move as one, then the tree is balanced around them', async ({
  browser
}) => {
  const keeper = await (await browser.newContext({ viewport: PHONE })).newPage()
  const computer = await (
    await browser.newContext({ viewport: COMPUTER })
  ).newPage()
  const link = await createFamilyFromHome(keeper, {
    givenNames: 'Jeanne',
    surname: 'Delorme'
  })
  await openSheetFromTree(keeper, KEEPER_NAME)
  await addRelative(keeper, 'Add a partner', {
    givenNames: 'Louis',
    surname: 'Martin'
  })
  await addRelative(keeper, 'Add a child', { givenNames: 'Rose' })

  await openHydrated(computer, link)
  await chooseLayout(computer, 'Free')
  const balance = treePage(computer).moveItem('Balance')
  await treePage(computer).move.click()
  await expect(balance, 'nobody was moved yet').toBeDisabled()

  await treePage(computer).moveItem('Move several people').click()
  await treePage(computer).person(KEEPER_NAME).click()
  await expect(computer.getByText('One person chosen.')).toBeVisible()
  await expect(
    computer.locator('.person-sheet'),
    'choosing opens no sheet'
  ).toHaveCount(0)
  const child = await boxOf(computer, CHILD_NAME)
  const keeperBox = await boxOf(computer, KEEPER_NAME)
  const partnerBox = await boxOf(computer, PARTNER_NAME)
  const right = Math.max(keeperBox.x, partnerBox.x) + keeperBox.width + 30
  const top = Math.min(keeperBox.y, partnerBox.y) - 30
  await computer.mouse.move(right, top)
  await computer.mouse.down()
  await computer.mouse.move(
    Math.min(keeperBox.x, partnerBox.x) + 10,
    top + 60,
    { steps: 6 }
  )
  await computer.mouse.up()
  await expect(
    computer.getByText('2 people chosen.'),
    'the frame chooses whoever it touches'
  ).toBeVisible()
  expect(await boxOf(computer, CHILD_NAME), 'and pans nothing').toEqual(child)

  const couple = await offsetOf(computer, PARTNER_NAME, KEEPER_NAME)
  const childBefore = await offsetOf(computer, CHILD_NAME, KEEPER_NAME)
  const held = await middleOf(computer, KEEPER_NAME)
  const saved = computer.waitForResponse(
    (response) => response.request().method() === 'POST' && response.ok()
  )
  await computer.mouse.move(held.x, held.y)
  await computer.mouse.down()
  await computer.waitForTimeout(HOLD_MS)
  await computer.mouse.move(held.x + 200, held.y + 25, { steps: 12 })
  await computer.mouse.up()
  await saved
  expect(
    await offsetOf(computer, PARTNER_NAME, KEEPER_NAME),
    'the other one comes along'
  ).toEqual(couple)
  expect(
    (await offsetOf(computer, CHILD_NAME, KEEPER_NAME)).x,
    'and whoever was not chosen stays'
  ).toBeLessThan(childBefore.x - 0.5)

  await computer.keyboard.press('Escape')
  await treePage(computer).move.click()
  await balance.click()
  const childFromMiddle = async () => {
    const { x } = await middleOf(computer, CHILD_NAME)
    const first = await middleOf(computer, KEEPER_NAME)
    const second = await middleOf(computer, PARTNER_NAME)
    return Math.abs(x - (first.x + second.x) / 2)
  }
  await expect
    .poll(childFromMiddle, 'the child comes back under their parents')
    .toBeLessThan(12)
  expect(await offsetOf(computer, PARTNER_NAME, KEEPER_NAME)).toEqual(couple)

  await computer.keyboard.press('Control+z')
  await expect
    .poll(childFromMiddle, 'one Ctrl+Z takes the balancing back')
    .toBeGreaterThan(100)
})

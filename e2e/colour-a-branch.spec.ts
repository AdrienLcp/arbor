import { expect, test } from '@playwright/test'

import {
  addRelative,
  backToSheetTop,
  createFamilyFromHome,
  openSheetFromTree
} from './support/journeys'
import {
  historyPage,
  inkPicker,
  personSheet,
  treePage
} from './support/locators'

const PARENT_NAME = 'Jeanne Delorme'
const PARTNER_NAME = 'Louis Martin'
const CHILD_NAME = 'Rose Delorme'

const YELLOW = /\bg1\b/
const PICKED = /\bpicked-ink\b/

test.use({ viewport: { height: 844, width: 390 } })

test('[e2e] a colour chosen for someone reaches their partner and children, who may still have their own', async ({
  page
}) => {
  await createFamilyFromHome(page, {
    givenNames: 'Jeanne',
    surname: 'Delorme'
  })
  await openSheetFromTree(page, PARENT_NAME)
  await addRelative(page, 'Add a partner', {
    givenNames: 'Louis',
    surname: 'Martin'
  })
  await addRelative(page, 'Add a child', { givenNames: 'Rose' })
  const stickerOf = (name: string) =>
    treePage(page).person(name).locator('.slot')
  await expect(stickerOf(CHILD_NAME)).toHaveClass(YELLOW)

  const inkOf = (name: string) =>
    stickerOf(name).evaluate((slot) =>
      slot.style.getPropertyValue('--picked-ink')
    )
  const picker = inkPicker(page)

  await backToSheetTop(page)
  await picker.open.click()
  await picker.hue.focus()
  for (let press = 0; press < 5; press += 1) await page.keyboard.press('PageUp')
  await expect(
    stickerOf(CHILD_NAME),
    'the branch wears the colour while it is picked'
  ).toHaveClass(PICKED)
  await picker.done.click()
  await expect
    .poll(() => inkOf(PARENT_NAME), 'a colour of no album is recorded')
    .toMatch(/^#[0-9a-f]{6}$/)
  const branchInk = await inkOf(PARENT_NAME)
  for (const name of [PARTNER_NAME, CHILD_NAME])
    expect(await inkOf(name), `${name} takes it too`).toBe(branchInk)

  await personSheet(page).relative(CHILD_NAME).click()
  await expect(
    page.getByRole('heading', { level: 2, name: CHILD_NAME })
  ).toBeVisible()
  await backToSheetTop(page)
  await picker.open.click()
  await picker.hue.focus()
  for (let press = 0; press < 5; press += 1) await page.keyboard.press('PageUp')
  await picker.done.click()
  await expect
    .poll(() => inkOf(CHILD_NAME), 'a child may have their own')
    .toMatch(new RegExp(`^(?!${branchInk})#[0-9a-f]{6}$`))
  expect(await inkOf(PARENT_NAME)).toBe(branchInk)

  await page.getByRole('link', { name: 'History of this sheet' }).click()
  await expect(
    historyPage(page).line('changed the colour of Rose Delorme')
  ).toBeVisible()
})

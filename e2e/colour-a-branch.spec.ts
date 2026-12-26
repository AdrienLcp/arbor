import { expect, test } from '@playwright/test'

import {
  addRelative,
  backToSheetTop,
  createFamilyFromHome,
  openSheetFromTree
} from './support/journeys'
import {
  editPersonDialog,
  formDialog,
  historyPage,
  personSheet,
  treePage
} from './support/locators'

const PARENT_NAME = 'Jeanne Delorme'
const PARTNER_NAME = 'Louis Martin'
const CHILD_NAME = 'Rose Delorme'

const YELLOW = /\bg1\b/
const GREEN = /\bg3\b/
const PURPLE = /\bg8\b/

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

  const colour = async (name: string) => {
    await backToSheetTop(page)
    await personSheet(page).editPerson.click()
    await formDialog(page)
      .getByRole('radio', { name: new RegExp(`^${name}`) })
      .check({ force: true })
    await editPersonDialog(page).save.click()
    await expect(formDialog(page)).toBeHidden()
  }
  await colour('Green')
  for (const name of [PARENT_NAME, PARTNER_NAME, CHILD_NAME]) {
    await expect(stickerOf(name)).toHaveClass(GREEN)
  }

  await personSheet(page).relative(CHILD_NAME).click()
  await expect(
    page.getByRole('heading', { level: 2, name: CHILD_NAME })
  ).toBeVisible()
  await colour('Purple')
  await expect(stickerOf(CHILD_NAME)).toHaveClass(PURPLE)
  await expect(stickerOf(PARENT_NAME)).toHaveClass(GREEN)

  await page.getByRole('link', { name: 'History of this sheet' }).click()
  await expect(
    historyPage(page).line('changed the colour of Rose Delorme')
  ).toBeVisible()
})

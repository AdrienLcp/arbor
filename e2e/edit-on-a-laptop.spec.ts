import { expect, test } from '@playwright/test'

import { openHydrated } from './support/journeys'
import {
  editPersonDialog,
  formDialog,
  personSheet,
  treePage
} from './support/locators'

/** A common laptop screen: shorter than the person form, which must scroll inside its floating panel. */
const LAPTOP = { height: 768, width: 1366 }

const DEMO_FAMILY_PATH = '/f/dem0fam1ym0re100'
const DEMO_TREE_PATH = `${DEMO_FAMILY_PATH}/tree`
const RENAMED_GIVEN_NAMES = 'Auguste Jean'

test('[e2e] on a laptop, the person form scrolls to its save button and saves', async ({
  browser
}) => {
  const page = await (await browser.newContext({ viewport: LAPTOP })).newPage()

  await openHydrated(page, `${DEMO_FAMILY_PATH}/tree/auguste-morel`)

  await personSheet(page).editPerson.click()
  const dialog = editPersonDialog(page)
  await dialog.givenNames.fill(RENAMED_GIVEN_NAMES)
  await dialog.save.click()

  await expect(formDialog(page), 'the saved form closes').toBeHidden()
  await expect(
    page.getByRole('heading', { name: `${RENAMED_GIVEN_NAMES} Morel` }),
    'the sheet shows the new given names'
  ).toBeVisible()
})

test('[e2e] on a laptop, closing a sheet reached from another one goes back to the tree', async ({
  browser
}) => {
  const page = await (await browser.newContext({ viewport: LAPTOP })).newPage()
  await openHydrated(page, DEMO_TREE_PATH)

  await treePage(page).person('Louis Morel').click()
  await expect(page).toHaveURL(/\/tree\/louis-morel$/)
  await treePage(page).person('Jeanne Morel').click()
  await expect(page).toHaveURL(/\/tree\/jeanne-morel$/)
  await personSheet(page).close.click()

  await expect(page).toHaveURL(new RegExp(`${DEMO_TREE_PATH}$`))
  await expect(personSheet(page).close, 'no sheet comes back').toBeHidden()
})

test('[e2e] on a laptop, a portrait shows on its sticker only under the pointer', async ({
  browser
}) => {
  const page = await (await browser.newContext({ viewport: LAPTOP })).newPage()
  await openHydrated(page, DEMO_TREE_PATH)

  const sticker = page
    .locator('.tree-card')
    .filter({ has: page.locator('.sticker-portrait') })
  const portrait = sticker.locator('.sticker-portrait')
  await expect(portrait).toHaveCSS('opacity', '0')
  await sticker.hover()
  await expect(portrait).toHaveCSS('opacity', '1')
})

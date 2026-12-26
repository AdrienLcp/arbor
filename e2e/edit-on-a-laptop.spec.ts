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
  await treePage(page).person('Pierre Morel').click()
  await expect(page).toHaveURL(/\/tree\/pierre-morel$/)
  await personSheet(page).close.click()

  await expect(page).toHaveURL(new RegExp(`${DEMO_TREE_PATH}$`))
  await expect(personSheet(page).close, 'no sheet comes back').toBeHidden()
})

test('[e2e] on a laptop, a photo shows beside its sticker under the pointer, and on every sticker once the visitor asks for them', async ({
  browser
}) => {
  const page = await (await browser.newContext({ viewport: LAPTOP })).newPage()
  await openHydrated(page, DEMO_TREE_PATH)
  const tree = treePage(page)
  const sticker = page
    .locator('.tree-card')
    .filter({ has: page.locator('.sticker-portrait') })
    .first()
  const peek = page.locator('.photo-peek')

  await expect(page.locator('.sticker-art').first()).toBeHidden()
  const box = await sticker.boundingBox()
  if (box === null) throw new Error('No sticker with a photo in sight')
  // A pointer crosses the page: one that lands on the sticker out of nowhere does not count as hovering.
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, {
    steps: 5
  })
  await expect(peek.locator('img')).toBeVisible()
  await page.mouse.wheel(0, -100)
  await expect(peek, 'the photo does not stay behind the tree').toBeHidden()

  await tree.photosSwitch.click()
  await expect(sticker.locator('.sticker-portrait')).toBeVisible()
  await expect(page.locator('.sticker-art').first()).toBeVisible()

  await page.reload()
  await expect(
    tree.photosSwitch,
    'the device remembers the choice'
  ).toHaveAttribute('aria-pressed', 'true')
})

test('[e2e] on a small computer screen, the bar is one line and the tree has the rest', async ({
  browser
}) => {
  const page = await (await browser.newContext({ viewport: LAPTOP })).newPage()
  await openHydrated(page, DEMO_TREE_PATH)

  const bar = await page.getByRole('banner').boundingBox()
  expect(bar?.height).toBeLessThan(60)
  await expect(page.locator('.site-footer')).toBeHidden()
})

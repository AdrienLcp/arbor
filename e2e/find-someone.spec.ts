import { expect, test } from '@playwright/test'

import { openHydrated } from './support/journeys'
import { personSheet, treePage } from './support/locators'

const DEMO_TREE_PATH = '/f/dem0fam1ym0re100/tree'
/** A sticker at its own size, in pixels across. */
const STICKER_WIDTH = 112

test('[e2e] finding someone closes in on them beside their open sheet, everyone still in the tree', async ({
  browser
}) => {
  const page = await (
    await browser.newContext({ viewport: { height: 768, width: 1366 } })
  ).newPage()
  await openHydrated(page, DEMO_TREE_PATH)
  const tree = treePage(page)
  const cards = page.locator('.tree-card')
  const everyone = await cards.count()
  await tree.find.fill('Emma')
  await page.getByRole('option', { name: /Emma/ }).click()

  await expect(page).toHaveURL(/\/tree\/emma-/)
  await expect(personSheet(page).close).toBeVisible()
  await expect(cards, 'nobody leaves the tree').toHaveCount(everyone)

  const sheetLeft = 1366 - 470
  await expect(async () => {
    const box = await tree.person('Emma Bertin').boundingBox()
    expect(box?.width).toBeGreaterThanOrEqual(STICKER_WIDTH - 1)
    const middle = (box?.x ?? 0) + (box?.width ?? 0) / 2
    expect(Math.abs(middle - sheetLeft / 2)).toBeLessThan(4)
  }).toPass()

  const found = await tree.person('Emma Bertin').boundingBox()
  await tree.viewMenu.click()
  await tree.view('Free').click()
  await expect(page.locator('.tree-card.is-movable').first()).toBeVisible()
  await expect(async () => {
    const box = await tree.person('Emma Bertin').boundingBox()
    expect(box?.width).toBeCloseTo(found?.width ?? 0, 0)
    expect(Math.abs((box?.x ?? 0) - (found?.x ?? 0))).toBeLessThan(4)
  }, 'another layout keeps the zoom and the person in place').toPass()
})

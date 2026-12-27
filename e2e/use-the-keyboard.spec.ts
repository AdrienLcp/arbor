import { expect, test } from '@playwright/test'

import { openHydrated } from './support/journeys'
import { formDialog, treePage } from './support/locators'

const DEMO_FAMILY_PATH = '/f/dem0fam1ym0re100'
const DEMO_TREE_PATH = `${DEMO_FAMILY_PATH}/tree`
/** Runs in the page, faster than any test could reach a card. */
const FOCUS_FIRST_CARD_SHOWN = `
  new MutationObserver((_, watcher) => {
    const card = document.querySelector('button.tree-card')
    if (card === null) return
    watcher.disconnect()
    card.focus()
  }).observe(document, { childList: true, subtree: true })
`
/** Longer than a page takes to settle its own focus once shown. */
const ARRIVAL_MS = 500

test('[e2e] one key finds someone, adds someone or zooms, and a tooltip names it', async ({
  page
}) => {
  await openHydrated(page, DEMO_TREE_PATH)
  const tree = treePage(page)
  const widthOfCard = async () =>
    (await page.locator('.tree-card').first().boundingBox())?.width ?? 0
  const fitted = await widthOfCard()

  await page.keyboard.press('+')
  await expect.poll(widthOfCard).toBeGreaterThan(fitted * 1.2)
  await page.keyboard.press('0')
  await expect.poll(widthOfCard).toBeCloseTo(fitted, 0)
  await page.keyboard.press('=')
  await expect.poll(widthOfCard).toBeGreaterThan(fitted * 1.2)
  const zoomed = await widthOfCard()
  await page.keyboard.press('-')
  await expect.poll(widthOfCard).toBeLessThan(zoomed * 0.9)

  const tooltip = page.getByRole('tooltip')
  // A tooltip waits for a mouse already on the move since the last key.
  await page.mouse.move(400, 400)
  await page.getByRole('button', { name: 'Zoom in' }).hover()
  await expect(tooltip).toHaveText('Zoom in (+)')
  await tree.add.hover()
  await expect(tooltip).toHaveText('Add someone (N)')
  await tree.find.hover()
  await expect(tooltip).toHaveText('Find someone (/)')

  await page.keyboard.press('/')
  await expect(tree.find).toBeFocused()
  await expect(tree.find).toHaveValue('')
  await page.keyboard.type('n+0')
  await expect(tree.find, 'a field keeps its own typing').toHaveValue('n+0')
  await expect(tooltip).toHaveCount(0)
  await expect(formDialog(page)).toHaveCount(0)

  await tree.find.fill('')
  await tree.find.blur()
  await page.keyboard.press('n')
  await expect(formDialog(page)).toBeVisible()
})

test('[e2e] someone reached as soon as a family link shows the tree keeps the focus', async ({
  page
}) => {
  await page.addInitScript({ content: FOCUS_FIRST_CARD_SHOWN })
  await openHydrated(page, DEMO_FAMILY_PATH)
  const reached = page.locator('button.tree-card').first()
  await expect(reached).toBeVisible()
  await page.waitForTimeout(ARRIVAL_MS)

  await expect(reached, 'the page does not take it back').toBeFocused()
})

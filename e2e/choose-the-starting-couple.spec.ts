import { expect, test } from '@playwright/test'

import {
  addRelative,
  createFamilyFromHome,
  openSheetFromTree,
  waitForHydration
} from './support/journeys'
import { familyAppBar, familySettingsPage } from './support/locators'

const COUPLE = 'Jeanne Delorme and Louis Martin'

test.use({ viewport: { height: 844, width: 390 } })

test('[e2e] the keeper chooses the couple the tree starts from, kept after a reload, then lets Arbor choose again', async ({
  page
}) => {
  await createFamilyFromHome(page, {
    givenNames: 'Jeanne',
    surname: 'Delorme'
  })
  await openSheetFromTree(page, 'Jeanne Delorme')
  await addRelative(page, 'Add a partner', {
    givenNames: 'Louis',
    surname: 'Martin'
  })
  await page.keyboard.press('Escape')
  await familyAppBar(page).menu.click()
  await familyAppBar(page).settings.click()

  const settings = familySettingsPage(page)
  await settings.startingCouple.fill('louis')
  await page.getByRole('option', { name: COUPLE }).click()
  await expect(settings.startsFrom(COUPLE)).toBeVisible()

  await page.reload()
  await waitForHydration(page)
  await expect(
    settings.startsFrom(COUPLE),
    'the choice is the family’s, not the page’s'
  ).toBeVisible()

  await settings.letArborChoose.click()
  await expect(
    settings.startsFrom('Arbor chooses by itself for now.')
  ).toBeVisible()
})

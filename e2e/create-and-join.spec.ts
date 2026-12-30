import { expect, test } from '@playwright/test'

import {
  createFamilyFromHome,
  openHydrated,
  waitForHydration
} from './support/journeys'
import {
  familyAppBar,
  familySettingsPage,
  linkRefusedScreen,
  sharePage,
  treePage,
  whoAmIDialog
} from './support/locators'

const FOUNDER = { givenNames: 'Jeanne', surname: 'Delorme' }
const FOUNDER_NAME = `${FOUNDER.givenNames} ${FOUNDER.surname}`
/** What the create form suggests from the surname while the tree name is left alone. */
const TREE_NAME = `The ${FOUNDER.surname} family`
const RENAMED_TREE_NAME = `The ${FOUNDER.surname} tree`

/**
 * Two phones: the founder's, and a relative's that only ever receives the link.
 * Separate browser contexts, so nothing the founder's device remembers leaks to the relative's.
 */
test('[e2e] a family is created, joined through its link, renamed, and locked out once the link is replaced', async ({
  browser
}) => {
  const founder = await (await browser.newContext()).newPage()
  const relative = await (await browser.newContext()).newPage()

  const link = await createFamilyFromHome(founder, FOUNDER)

  await familyAppBar(founder).menu.click()
  await familyAppBar(founder).share.click()
  const keeperLink = (await sharePage(founder).keeperLink.textContent()) ?? ''
  const keeperKey = new URL(keeperLink).hash
  await sharePage(founder).openTree.click()
  await expect(treePage(founder).person(FOUNDER_NAME)).toBeVisible()
  const copiedAddress = founder.url()
  expect(
    new URL(copiedAddress).hash,
    'the address bar carries the family key, even on the keeper’s device'
  ).toBe(new URL(link).hash)

  await openHydrated(relative, copiedAddress.replace(/#.*$/, ''))
  await expect(
    linkRefusedScreen(relative).keylessTitle,
    'an address without its key says so, not that the link was replaced'
  ).toBeVisible()

  await openHydrated(relative, copiedAddress)
  await expect(
    familyAppBar(relative).familyName(TREE_NAME),
    'a relative arriving by the link lands on the family’s tree'
  ).toBeVisible()
  await expect(
    treePage(relative).sayWhoYouAre,
    'the tree asks the relative nothing: the link is enough to change it'
  ).toBeHidden()
  await familyAppBar(relative).menu.click()
  await familyAppBar(relative).settings.click()
  await treePage(relative).sayWhoYouAre.click()
  await whoAmIDialog(relative).person(FOUNDER_NAME).click()
  await expect(
    treePage(relative).youAre(FOUNDER_NAME),
    'the relative may still say who they are, and the choice is remembered'
  ).toBeVisible()

  await familyAppBar(founder).menu.click()
  await familyAppBar(founder).settings.click()
  const settings = familySettingsPage(founder)
  await settings.familyName.fill(RENAMED_TREE_NAME)
  await settings.saveName.click()
  await expect(
    familyAppBar(founder).familyName(RENAMED_TREE_NAME),
    'the keeper renames the family, and the bar shows the new name'
  ).toBeVisible()

  await settings.replaceLink.click()
  await settings.confirmReplace.click()
  await expect(
    settings.replaced,
    'the keeper is told the new link is ready'
  ).toBeVisible()

  expect(
    new URL(founder.url()).hash,
    'the address bar follows the new link at once'
  ).not.toBe(new URL(link).hash)

  const secondDevice = await (await browser.newContext()).newPage()
  await openHydrated(secondDevice, keeperLink)
  await expect(
    familyAppBar(secondDevice).familyName(RENAMED_TREE_NAME)
  ).toBeVisible()
  expect(
    secondDevice.url(),
    'the keeper key never stays in the address bar'
  ).not.toContain(keeperKey)

  await openHydrated(secondDevice, founder.url())
  await expect(
    familyAppBar(secondDevice).familyName(RENAMED_TREE_NAME),
    'the address copied after the replacement opens the tree'
  ).toBeVisible()

  await relative.reload()
  await waitForHydration(relative)
  await expect(
    linkRefusedScreen(relative).title,
    'the old link no longer opens the tree'
  ).toBeVisible()
})

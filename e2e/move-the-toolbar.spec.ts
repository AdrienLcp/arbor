import { expect, type Page, test } from '@playwright/test'

import { openHydrated } from './support/journeys'

const DEMO_TREE_PATH = '/f/dem0fam1ym0re100/tree'

const boxOf = async (page: Page, selector: string) => {
  const box = await page.locator(selector).boundingBox()
  if (box === null) throw new Error(`${selector} is not on the page`)
  return box
}

/** How far the bar stands from each edge of the canvas, and which way it runs. */
const standingOf = async (page: Page) => {
  const canvas = await boxOf(page, '.tree-canvas')
  const bar = await boxOf(page, '.tree-zoom')
  const gaps = {
    bottom: canvas.y + canvas.height - bar.y - bar.height,
    left: bar.x - canvas.x,
    right: canvas.x + canvas.width - bar.x - bar.width,
    top: bar.y - canvas.y
  }
  return {
    edges: Object.entries(gaps)
      .filter(([, gap]) => gap >= 0 && gap <= 40)
      .map(([edge]) => edge),
    isInside: Object.values(gaps).every((gap) => gap >= 0),
    isRow: bar.width > bar.height
  }
}

const dragBarTo = async (page: Page, share: { x: number; y: number }) => {
  const canvas = await boxOf(page, '.tree-canvas')
  const grip = await boxOf(page, '.tools-grip')
  await page.mouse.move(grip.x + grip.width / 2, grip.y + grip.height / 2)
  await page.mouse.down()
  await page.mouse.move(
    canvas.x + canvas.width * share.x,
    canvas.y + canvas.height * share.y,
    { steps: 15 }
  )
  await page.mouse.up()
}

test('[e2e] the toolbar goes to any edge of the tree, turns with it, and stays there', async ({
  page
}) => {
  await openHydrated(page, DEMO_TREE_PATH)
  expect(await standingOf(page)).toEqual({
    edges: ['bottom', 'right'],
    isInside: true,
    isRow: false
  })

  await dragBarTo(page, { x: 0.4, y: 0.02 })
  await expect
    .poll(() => standingOf(page))
    .toEqual({ edges: ['top'], isInside: true, isRow: true })
  await dragBarTo(page, { x: 0.01, y: 0.3 })
  await expect
    .poll(() => standingOf(page))
    .toEqual({ edges: ['left'], isInside: true, isRow: false })
  await dragBarTo(page, { x: 0.4, y: 0.98 })
  await expect
    .poll(() => standingOf(page))
    .toEqual({ edges: ['bottom'], isInside: true, isRow: true })
  const dropped = await boxOf(page, '.tree-zoom')

  await page.reload()
  await expect.poll(() => boxOf(page, '.tree-zoom')).toEqual(dropped)

  await page.getByRole('button', { name: 'Move the toolbar' }).press('Enter')
  await expect
    .poll(async () => (await standingOf(page)).edges, 'the keyboard moves it')
    .toContain('left')
})
